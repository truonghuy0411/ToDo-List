import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
    ArrowUpDown,
    Calendar,
    Check,
    Clock,
    Command,
    Keyboard,
    Loader2,
    Menu,
    Moon,
    Plus,
    Search,
    Sun,
    Trash2,
    Volume2,
    VolumeX,
    Waves,
    X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { useI18n } from "../i18n";
import type { Task, TaskPriority, TaskStatus, User } from "../types";
import {
    DUE_PRESETS,
    formatDateTime,
    formatRelativeDue,
    getPresetDueDate,
    isDueToday,
    isDueUpcoming,
    isTaskOverdue,
} from "../utils/date";
import {
    isSoundEnabled,
    playBubblePop,
    setSoundEnabled,
} from "../utils/sound";
import { AmbientGoldfishBg } from "./AmbientGoldfishBg";
import { CalendarView } from "./CalendarView";
import { CelebrationBubbles } from "./CelebrationBubbles";
import { CommandPalette } from "./CommandPalette";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyState } from "./EmptyState";
import { FocusOverlay, type FocusPhase } from "./FocusOverlay";
import { GanttView } from "./GanttView";
import { KanbanBoard } from "./KanbanBoard";
import { Sidebar, type LayoutView, type SmartView } from "./Sidebar";
import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { TaskSkeleton } from "./TaskSkeleton";
import { Toast, type ToastMessage } from "./Toast";

type FilterStatus = "all" | TaskStatus;
type SortOption = "newest" | "due_soonest" | "priority_high";

interface TaskBoardProps {
    user: User;
    isDark: boolean;
    onToggleTheme: () => void;
    onLogout: () => void;
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
    high: 3,
    medium: 2,
    low: 1,
};

const PRIORITY_STYLES: Record<
    TaskPriority,
    {
        dot: string;
        label: string;
        badge: string;
        border: string;
        text: string;
        card: string;
    }
> = {
    low: {
        dot: "bg-sky-500",
        label: "Low",
        badge:
            "bg-sky-100/80 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/40 hover:bg-sky-200/70 dark:hover:bg-sky-500/30",
        border: "border-l-sky-500",
        text: "text-sky-700 dark:text-sky-300",
        card: "bg-sky-50/70 dark:bg-sky-950/25 border-sky-200/80 dark:border-sky-500/25 hover:bg-sky-50/95 dark:hover:bg-sky-950/35",
    },
    medium: {
        dot: "bg-amber-500",
        label: "Medium",
        badge:
            "bg-amber-100/80 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-300/80 dark:border-amber-500/40 hover:bg-amber-200/70 dark:hover:bg-amber-500/30",
        border: "border-l-amber-500",
        text: "text-amber-800 dark:text-amber-300",
        card: "bg-amber-50/70 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-500/25 hover:bg-amber-50/95 dark:hover:bg-amber-950/35",
    },
    high: {
        dot: "bg-rose-500",
        label: "High",
        badge:
            "bg-rose-100/80 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 border-rose-300/80 dark:border-rose-500/40 hover:bg-rose-200/70 dark:hover:bg-rose-500/30",
        border: "border-l-rose-500",
        text: "text-rose-700 dark:text-rose-300",
        card: "bg-rose-50/75 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-500/25 hover:bg-rose-50/95 dark:hover:bg-rose-950/35",
    },
};

const STATUS_BADGE_STYLES: Record<TaskStatus, string> = {
    todo: "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border-zinc-300/90 dark:border-zinc-700 hover:bg-zinc-200/80 dark:hover:bg-zinc-700",
    in_progress:
        "bg-blue-50 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 border-blue-300/80 dark:border-blue-500/40 hover:bg-blue-100 dark:hover:bg-blue-500/30",
    done: "bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300/80 dark:border-emerald-500/40 hover:bg-emerald-100 dark:hover:bg-emerald-500/30",
};

const BUBBLE_PARTICLES = [
    { x: "-14px", y: "-14px", size: 5, color: "bg-sky-400" },
    { x: "14px", y: "-12px", size: 4, color: "bg-amber-400" },
    { x: "16px", y: "6px", size: 5, color: "bg-sky-300" },
    { x: "-15px", y: "8px", size: 4, color: "bg-amber-300" },
    { x: "0px", y: "-18px", size: 4, color: "bg-sky-400" },
    { x: "5px", y: "15px", size: 3.5, color: "bg-emerald-400" },
];

export function TaskBoard({
    user,
    isDark,
    onToggleTheme,
    onLogout,
}: TaskBoardProps) {
    const { lang, t, toggleLang } = useI18n();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeView, setActiveView] = useState<SmartView>("all");
    const [layoutView, setLayoutView] = useState<LayoutView>("list");
    const [filter, setFilter] = useState<FilterStatus>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
    const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
    const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
    const [pondOn, setPondOn] = useState<boolean>(() => {
        const saved = localStorage.getItem("goldiedo_pond_enabled");
        return saved === null ? true : saved === "true";
    });
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
        return localStorage.getItem("goldiedo_sidebar_collapsed") === "true";
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [celebrating, setCelebrating] = useState(false);
    const [focusPhase, setFocusPhase] = useState<FocusPhase | null>(null);
    const [justCompletedId, setJustCompletedId] = useState<number | null>(null);
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
    const [editingTitle, setEditingTitle] = useState("");
    const [toast, setToast] = useState<ToastMessage | null>(null);
    const toastTimerRef = useRef<number | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<TaskPriority>("medium");
    const [dueDate, setDueDate] = useState("");
    const [showOptions, setShowOptions] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const titleInputRef = useRef<HTMLInputElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    function showToast(text: string, onUndo?: () => void) {
        if (toastTimerRef.current) {
            window.clearTimeout(toastTimerRef.current);
        }
        setToast({ id: Date.now(), text, onUndo });
        toastTimerRef.current = window.setTimeout(() => {
            setToast(null);
        }, 3600);
    }

    function triggerCelebration(message?: string) {
        setCelebrating(true);
        window.setTimeout(() => setCelebrating(false), 2100);
        if (message) {
            showToast(message);
        }
    }

    // Keyboard shortcuts (Linear-style): Ctrl+K = command palette, N = new task, / = search, 1-4 = views, ? = help
    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setCommandOpen((prev) => !prev);
                return;
            }

            const target = e.target as HTMLElement | null;
            const isTyping =
                target?.tagName === "INPUT" ||
                target?.tagName === "TEXTAREA" ||
                target?.tagName === "SELECT" ||
                target?.isContentEditable;

            if (e.key === "Escape" && showShortcuts) {
                setShowShortcuts(false);
                return;
            }

            if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

            if (e.key === "n" || e.key === "N") {
                e.preventDefault();
                setShowOptions(true);
                titleInputRef.current?.focus();
            } else if (e.key === "/") {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === "1") {
                setLayoutView("list");
            } else if (e.key === "2") {
                setLayoutView("kanban");
            } else if (e.key === "3") {
                setLayoutView("calendar");
            } else if (e.key === "4") {
                setLayoutView("gantt");
            } else if (e.key === "?") {
                e.preventDefault();
                setShowShortcuts((prev) => !prev);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [showShortcuts]);

    useEffect(() => {
        async function fetchTasks() {
            try {
                const data = await apiRequest<{ tasks: Task[] }>("/tasks");
                setTasks(data.tasks);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load tasks");
            } finally {
                setLoading(false);
            }
        }

        fetchTasks();
    }, []);

    async function handleCreateTask(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) return;

        setError(null);
        setSubmitting(true);

        try {
            const data = await apiRequest<{ task: Task }>("/tasks", {
                method: "POST",
                body: JSON.stringify({
                    title: title.trim(),
                    description: description.trim() || null,
                    priority,
                    due_date: dueDate ? new Date(dueDate).toISOString() : null,
                }),
            });

            setTasks((prev) => [data.task, ...prev]);
            setTitle("");
            setDescription("");
            setPriority("medium");
            setDueDate("");
            setShowOptions(false);
            showToast("Task created");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create task");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleStatusChange(
        taskId: number,
        newStatus: TaskStatus,
        skipToast = false
    ) {
        setError(null);
        const previousStatus = tasks.find((t) => t.id === taskId)?.status;
        try {
            const data = await apiRequest<{ task: Task }>(`/tasks/${taskId}`, {
                method: "PATCH",
                body: JSON.stringify({ status: newStatus }),
            });

            setTasks((prev) =>
                prev.map((task) => (task.id === taskId ? data.task : task))
            );

            if (newStatus === "done") {
                playBubblePop();
                setJustCompletedId(taskId);
                setTimeout(() => setJustCompletedId(null), 600);

                // Check if this finished the last remaining Today task
                const completedTask = tasks.find((t) => t.id === taskId);
                const remainingTodayAfter = tasks.filter(
                    (t) =>
                        t.id !== taskId &&
                        t.status !== "done" &&
                        isDueToday(t.due_date)
                ).length;

                if (
                    completedTask &&
                    previousStatus !== "done" &&
                    isDueToday(completedTask.due_date) &&
                    remainingTodayAfter === 0
                ) {
                    triggerCelebration(t.toastAllTodayDone);
                } else if (!skipToast && previousStatus && previousStatus !== "done") {
                    showToast(t.toastTaskCompleted, () => {
                        handleStatusChange(taskId, previousStatus, true);
                    });
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update task");
        }
    }

    async function handleInlineTitleSave(task: Task) {
        const trimmed = editingTitle.trim();
        setEditingTaskId(null);
        if (!trimmed || trimmed === task.title) return;

        setError(null);
        try {
            const data = await apiRequest<{ task: Task }>(`/tasks/${task.id}`, {
                method: "PATCH",
                body: JSON.stringify({ title: trimmed }),
            });
            setTasks((prev) =>
                prev.map((t) => (t.id === task.id ? data.task : t))
            );
            showToast(t.toastTaskRenamed);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to rename task");
        }
    }

    async function handlePriorityChange(taskId: number, newPriority: TaskPriority) {
        setError(null);
        try {
            const data = await apiRequest<{ task: Task }>(`/tasks/${taskId}`, {
                method: "PATCH",
                body: JSON.stringify({ priority: newPriority }),
            });

            setTasks((prev) =>
                prev.map((task) => (task.id === taskId ? data.task : task))
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update priority");
        }
    }

    async function handleDeleteTask(taskId: number) {
        setError(null);
        try {
            await apiRequest(`/tasks/${taskId}`, { method: "DELETE" });
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
            showToast(t.toastTaskDeleted);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete task");
        }
    }

    const selectedTask = useMemo(
        () =>
            selectedTaskId === null
                ? null
                : (tasks.find((t) => t.id === selectedTaskId) ?? null),
        [tasks, selectedTaskId]
    );

    const smartViewCounts = useMemo(
        () => ({
            all: tasks.length,
            today: tasks.filter((t) => t.status !== "done" && isDueToday(t.due_date))
                .length,
            upcoming: tasks.filter((t) => isDueUpcoming(t.due_date, t.status)).length,
            overdue: tasks.filter((t) => isTaskOverdue(t.due_date, t.status)).length,
            completed: tasks.filter((t) => t.status === "done").length,
        }),
        [tasks]
    );

    const viewTasks = useMemo(
        () =>
            tasks.filter((t) => {
                if (activeView === "today")
                    return t.status !== "done" && isDueToday(t.due_date);
                if (activeView === "upcoming")
                    return isDueUpcoming(t.due_date, t.status);
                if (activeView === "overdue")
                    return isTaskOverdue(t.due_date, t.status);
                if (activeView === "completed") return t.status === "done";
                return true;
            }),
        [tasks, activeView]
    );

    const counts = useMemo(
        () => ({
            all: viewTasks.length,
            todo: viewTasks.filter((t) => t.status === "todo").length,
            in_progress: viewTasks.filter((t) => t.status === "in_progress").length,
            done: viewTasks.filter((t) => t.status === "done").length,
        }),
        [viewTasks]
    );

    const filteredTasks = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase();
        return viewTasks
            .filter((t) => (filter === "all" ? true : t.status === filter))
            .filter((t) => {
                if (!normalizedSearch) return true;
                return (
                    t.title.toLowerCase().includes(normalizedSearch) ||
                    (t.description ?? "").toLowerCase().includes(normalizedSearch)
                );
            })
            .sort((a, b) => {
                if (sortBy === "priority_high") {
                    return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
                }
                if (sortBy === "due_soonest") {
                    if (!a.due_date && !b.due_date) return 0;
                    if (!a.due_date) return 1;
                    if (!b.due_date) return -1;
                    return (
                        new Date(a.due_date).getTime() -
                        new Date(b.due_date).getTime()
                    );
                }
                return (
                    new Date(b.created_at).getTime() -
                    new Date(a.created_at).getTime()
                );
            });
    }, [viewTasks, filter, searchQuery, sortBy]);

    const completionPct =
        counts.all === 0 ? 0 : Math.round((counts.done / counts.all) * 100);

    return (
        <div className="flex h-screen overflow-hidden workspace-bg text-zinc-900 dark:text-zinc-100">
            <Sidebar
                user={user}
                activeView={activeView}
                layoutView={layoutView}
                counts={smartViewCounts}
                collapsed={sidebarCollapsed}
                mobileOpen={mobileMenuOpen}
                onToggleCollapse={() => {
                    const next = !sidebarCollapsed;
                    setSidebarCollapsed(next);
                    localStorage.setItem("goldiedo_sidebar_collapsed", String(next));
                }}
                onCloseMobile={() => setMobileMenuOpen(false)}
                onSelectView={(view) => {
                    setActiveView(view);
                    setFilter("all");
                }}
                onSelectLayout={(layout) => setLayoutView(layout)}
                onLaunchFocus={(mode) => setFocusPhase(mode)}
                onLogout={onLogout}
            />

            <main className="relative flex-1 overflow-y-auto">
                {pondOn && <AmbientGoldfishBg />}

                {/* Top floating bar (Mobile menu left + Utility bar right) */}
                <div className="sticky top-0 z-20 flex items-center justify-between lg:justify-end px-4 sm:px-8 pt-4 pointer-events-none">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Open navigation"
                        className="lg:hidden pointer-events-auto p-2.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 shadow-sm cursor-pointer"
                    >
                        <Menu className="w-4.5 h-4.5" />
                    </button>

                    <div className="pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setCommandOpen(true)}
                            title={`${t.scCommandPalette} (Ctrl + K)`}
                            aria-label={t.scCommandPalette}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                        >
                            <Command className="w-3.5 h-3.5 text-amber-500" />
                            <span className="hidden sm:inline">{t.quick}</span>
                            <kbd className="hidden sm:inline text-[10px] font-mono px-1 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-400">
                                Ctrl K
                            </kbd>
                        </button>
                        <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />
                        <button
                            type="button"
                            onClick={toggleLang}
                            title={lang === "en" ? "Chuyển sang Tiếng Việt" : "Switch to English"}
                            aria-label="Toggle language"
                            className="px-2 py-1.5 text-xs font-bold tracking-wide text-zinc-700 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/15 rounded-lg transition cursor-pointer"
                        >
                            {lang === "vi" ? "VI" : "EN"}
                        </button>
                        <span className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />
                        <button
                            type="button"
                            onClick={() => {
                                const next = !pondOn;
                                setPondOn(next);
                                localStorage.setItem("goldiedo_pond_enabled", String(next));
                                showToast(next ? t.toastPondOn : t.toastPondOff);
                            }}
                            title={pondOn ? "Zen focus mode (hide pond)" : "Show aquarium pond"}
                            aria-label={pondOn ? "Hide aquarium pond" : "Show aquarium pond"}
                            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                        >
                            <Waves
                                className={`w-4.5 h-4.5 ${
                                    pondOn ? "text-sky-500" : "text-zinc-400"
                                }`}
                            />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const next = !soundOn;
                                setSoundOn(next);
                                setSoundEnabled(next);
                                if (next) playBubblePop();
                            }}
                            title={soundOn ? "Mute sounds" : "Enable sounds"}
                            aria-label={soundOn ? "Mute sounds" : "Enable sounds"}
                            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                        >
                            {soundOn ? (
                                <Volume2 className="w-4.5 h-4.5 text-amber-500" />
                            ) : (
                                <VolumeX className="w-4.5 h-4.5" />
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={onToggleTheme}
                            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                        >
                            {isDark ? (
                                <Sun className="w-4.5 h-4.5 text-amber-400" />
                            ) : (
                                <Moon className="w-4.5 h-4.5" />
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowShortcuts(true)}
                            title="Keyboard shortcuts (?)"
                            aria-label="Keyboard shortcuts"
                            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                        >
                            <Keyboard className="w-4.5 h-4.5" />
                        </button>
                    </div>
                </div>

                <div
                    className={`relative z-10 ${
                        layoutView === "list" ? "max-w-5xl" : "max-w-7xl"
                    } mx-auto px-8 pt-2 pb-10 space-y-6 transition-all`}
                >
                    {/* Heading + Progress Bar + Search & Sort toolbar */}
                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                        <div className="space-y-1.5">
                            <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                                {activeView === "all"
                                    ? t.allTasks
                                    : activeView === "today"
                                      ? t.today
                                      : activeView === "upcoming"
                                        ? t.upcoming
                                        : activeView === "overdue"
                                          ? t.overdue
                                          : t.completed}
                            </h1>
                            <div className="flex items-center gap-3">
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                    {lang === "vi"
                                        ? `Đã xong ${counts.done}/${counts.all} việc (${completionPct}%)`
                                        : `${counts.done} of ${counts.all} completed (${completionPct}%)`}
                                </p>
                                {counts.all > 0 && (
                                    <div className="w-28 h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                                        <div
                                            style={{ width: `${completionPct}%` }}
                                            className={`h-full rounded-full transition-all duration-500 ${
                                                completionPct === 100
                                                    ? "bg-emerald-500"
                                                    : "bg-amber-500"
                                            }`}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Search input */}
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={t.searchPlaceholder}
                                    className="w-48 sm:w-56 pl-8 pr-7 py-1.5 text-xs bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        aria-label="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Sort selector */}
                            <div className="inline-flex items-center gap-1.5 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5">
                                <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                                    aria-label="Sort tasks"
                                    className="text-xs text-zinc-700 dark:text-zinc-300 bg-transparent focus:outline-none cursor-pointer"
                                >
                                    <option value="newest" className="dark:bg-zinc-900">{t.sortNewest}</option>
                                    <option value="due_soonest" className="dark:bg-zinc-900">{t.sortDueSoonest}</option>
                                    <option value="priority_high" className="dark:bg-zinc-900">{t.sortPriorityHigh}</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Status filter pills (only in List view) */}
                    {layoutView === "list" && activeView !== "completed" && (
                        <div className="inline-flex items-center p-1 bg-zinc-200/60 dark:bg-zinc-800/80 rounded-lg">
                            {(["all", "todo", "in_progress", "done"] as FilterStatus[]).map(
                                (tab) => {
                                    const active = filter === tab;
                                    return (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setFilter(tab)}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${active
                                                ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                                                }`}
                                        >
                                            {tab === "all"
                                                ? t.filterAll
                                                : tab === "todo"
                                                  ? t.statusTodo
                                                  : tab === "in_progress"
                                                    ? t.statusInProgress
                                                    : t.statusDone}
                                            <span className="ml-1.5 text-zinc-400 dark:text-zinc-500">{counts[tab]}</span>
                                        </button>
                                    );
                                }
                            )}
                        </div>
                    )}

            {error && (
                <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleCreateTask}
                className="bg-white/88 dark:bg-zinc-900/85 backdrop-blur-[2px] border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-3 shadow-xs space-y-3"
            >
                <div className="flex items-center gap-2">
                    <input
                        ref={titleInputRef}
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onFocus={() => setShowOptions(true)}
                        placeholder={t.addTaskPlaceholder}
                        className="flex-1 px-2 py-1.5 text-sm bg-transparent text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
                    />
                    <button
                        type={title.trim() ? "submit" : "button"}
                        disabled={submitting}
                        onClick={() => {
                            if (!title.trim()) {
                                setShowOptions(true);
                                titleInputRef.current?.focus();
                            }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-medium rounded-lg shadow-xs transition cursor-pointer"
                    >
                        {submitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Plus className="w-3.5 h-3.5" />
                        )}
                        Add
                    </button>
                </div>

                {showOptions && (
                    <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 text-xs text-zinc-700 dark:text-zinc-300 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 bg-transparent focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-3 px-2">
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-zinc-500 dark:text-zinc-400">Priority:</span>
                                <select
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                                    className="text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs text-zinc-500 dark:text-zinc-400">Due:</span>
                                <input
                                    type="datetime-local"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="text-xs text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                />
                                {dueDate ? (
                                    <button
                                        type="button"
                                        onClick={() => setDueDate("")}
                                        className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 px-1.5 py-0.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                ) : (
                                    <span className="text-xs text-zinc-400 dark:text-zinc-500">No deadline</span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 px-2">
                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mr-0.5">Quick set:</span>
                            {DUE_PRESETS.map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => setDueDate(getPresetDueDate(preset.hours))}
                                    className="px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300 border border-transparent hover:border-amber-200 dark:hover:border-amber-500/40 rounded-md transition cursor-pointer"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </form>

            {loading ? (
                <TaskSkeleton />
            ) : layoutView === "kanban" ? (
                <KanbanBoard
                    tasks={filteredTasks}
                    currentUserId={user.id}
                    onSelectTask={(task) => setSelectedTaskId(task.id)}
                    onStatusChange={handleStatusChange}
                />
            ) : layoutView === "calendar" ? (
                <CalendarView
                    tasks={filteredTasks}
                    onSelectTask={(task) => setSelectedTaskId(task.id)}
                />
            ) : layoutView === "gantt" ? (
                <GanttView
                    tasks={filteredTasks}
                    onSelectTask={(task) => setSelectedTaskId(task.id)}
                />
            ) : filteredTasks.length === 0 ? (
                <EmptyState
                    activeView={activeView}
                    hasSearchOrFilter={
                        searchQuery.trim().length > 0 || filter !== "all"
                    }
                    onCreateTask={() => {
                        setShowOptions(true);
                        titleInputRef.current?.focus();
                    }}
                    onClearFilters={() => {
                        setSearchQuery("");
                        setFilter("all");
                    }}
                />
            ) : (
                <div className="space-y-2.5">
                    {filteredTasks.map((task) => {
                        const isDone = task.status === "done";
                        const priorityMeta = PRIORITY_STYLES[task.priority];
                        const overdue = isTaskOverdue(task.due_date, task.status);
                        const relativeDue = formatRelativeDue(task.due_date, task.status);
                        const isEditing = editingTaskId === task.id;

                        return (
                            <div
                                key={task.id}
                                className={`group flex items-start gap-4 px-5 py-4.5 rounded-xl border border-l-[4px] backdrop-blur-[3px] shadow-xs transition ${
                                    isDone
                                        ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-500/25 border-l-emerald-500 hover:bg-emerald-50/85 dark:hover:bg-emerald-950/30"
                                        : `${priorityMeta.card} ${priorityMeta.border}`
                                }`}
                            >
                                <div className="relative mt-0.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleStatusChange(task.id, isDone ? "todo" : "done")
                                        }
                                        aria-label="Toggle task status"
                                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition cursor-pointer ${
                                            justCompletedId === task.id ? "animate-done-pop" : ""
                                        } ${isDone
                                            ? "bg-amber-500 border-amber-500 text-white"
                                            : "border-zinc-300 dark:border-zinc-600 hover:border-amber-500 bg-white dark:bg-zinc-900"
                                            }`}
                                    >
                                        {isDone && <Check className="w-3 h-3 stroke-[2.5]" />}
                                    </button>

                                    {/* Bubble burst micro-celebration */}
                                    {justCompletedId === task.id && (
                                        <span className="pointer-events-none absolute inset-0">
                                            {BUBBLE_PARTICLES.map((b, i) => (
                                                <span
                                                    key={i}
                                                    style={
                                                        {
                                                            width: b.size,
                                                            height: b.size,
                                                            left: "50%",
                                                            top: "50%",
                                                            "--bx": b.x,
                                                            "--by": b.y,
                                                        } as CSSProperties
                                                    }
                                                    className={`absolute rounded-full ${b.color} animate-bubble-burst`}
                                                />
                                            ))}
                                        </span>
                                    )}
                                </div>

                                <div
                                    className="flex-1 min-w-0 cursor-pointer"
                                    onClick={() => {
                                        if (!isEditing) setSelectedTaskId(task.id);
                                    }}
                                >
                                    <div className="flex items-center gap-2">
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                autoFocus
                                                value={editingTitle}
                                                onClick={(e) => e.stopPropagation()}
                                                onChange={(e) => setEditingTitle(e.target.value)}
                                                onBlur={() => handleInlineTitleSave(task)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        handleInlineTitleSave(task);
                                                    } else if (e.key === "Escape") {
                                                        setEditingTaskId(null);
                                                    }
                                                }}
                                                className="flex-1 px-2 py-0.5 text-sm font-medium bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-amber-500 rounded-md focus:outline-none"
                                            />
                                        ) : (
                                            <p
                                                onDoubleClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingTaskId(task.id);
                                                    setEditingTitle(task.title);
                                                }}
                                                title="Click for details · Double-click to rename"
                                                className={`text-[15px] font-semibold tracking-[-0.01em] leading-snug ${isDone ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-950 dark:text-white"
                                                    }`}
                                            >
                                                {task.title}
                                            </p>
                                        )}
                                        {task.creator_id !== user.id && (
                                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-300/70 dark:border-amber-500/40 shrink-0">
                                                Shared
                                            </span>
                                        )}
                                    </div>
                                    {task.description && (
                                        <p className="text-[13px] text-zinc-600 dark:text-zinc-300 mt-1 line-clamp-2">
                                            {task.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2.5 mt-2.5 text-xs">
                                        <span
                                            className={`inline-flex items-center gap-1.5 font-semibold ${priorityMeta.text}`}
                                        >
                                            <span
                                                className={`w-2 h-2 rounded-full ${priorityMeta.dot}`}
                                            />
                                            {priorityMeta.label}
                                        </span>

                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/80 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-200 font-medium">
                                            <Clock className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                                            Created {formatDateTime(task.created_at)}
                                        </span>

                                        {task.due_date ? (
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-semibold ${
                                                    overdue
                                                        ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/35"
                                                        : "bg-zinc-100/90 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-100 border-zinc-200/90 dark:border-zinc-700"
                                                }`}
                                            >
                                                <Calendar className="w-3.5 h-3.5" />
                                                Due {formatDateTime(task.due_date)}
                                                {relativeDue && (
                                                    <span
                                                        className={`text-[11px] px-1.5 py-0.25 rounded-full font-bold ${
                                                            overdue
                                                                ? "bg-rose-600 text-white"
                                                                : "bg-amber-500 text-white"
                                                        }`}
                                                    >
                                                        {relativeDue}
                                                    </span>
                                                )}
                                            </span>
                                        ) : (
                                            <span className="text-zinc-400 dark:text-zinc-500 font-medium">
                                                No deadline
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <select
                                        value={task.priority}
                                        onChange={(e) =>
                                            handlePriorityChange(task.id, e.target.value as TaskPriority)
                                        }
                                        aria-label="Task priority"
                                        className={`text-xs font-semibold border rounded-lg px-2.5 py-1.5 focus:outline-none transition cursor-pointer ${priorityMeta.badge}`}
                                    >
                                        <option value="low" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">Low</option>
                                        <option value="medium" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">Medium</option>
                                        <option value="high" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">High</option>
                                    </select>

                                    <select
                                        value={task.status}
                                        onChange={(e) =>
                                            handleStatusChange(task.id, e.target.value as TaskStatus)
                                        }
                                        aria-label="Task status"
                                        className={`text-xs font-semibold border rounded-lg px-2.5 py-1.5 focus:outline-none transition cursor-pointer ${STATUS_BADGE_STYLES[task.status]}`}
                                    >
                                        <option value="todo" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">To do</option>
                                        <option value="in_progress" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">In progress</option>
                                        <option value="done" className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">Done</option>
                                    </select>

                                    {task.creator_id === user.id && (
                                        <button
                                            type="button"
                                            onClick={() => setPendingDeleteTask(task)}
                                            aria-label="Delete task"
                                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
                    {selectedTask && (
                        <TaskDetailDrawer
                            task={selectedTask}
                            currentUserId={user.id}
                            onClose={() => setSelectedTaskId(null)}
                            onUpdated={(updated) =>
                                setTasks((prev) =>
                                    prev.map((t) => (t.id === updated.id ? updated : t))
                                )
                            }
                            onDeleted={(deletedId) =>
                                setTasks((prev) => prev.filter((t) => t.id !== deletedId))
                            }
                        />
                    )}

                    {pendingDeleteTask && (
                        <ConfirmDialog
                            title="Delete task?"
                            message={`Do you want to delete "${pendingDeleteTask.title}"? All its comments, document, and attachments will also be permanently removed.`}
                            onCancel={() => setPendingDeleteTask(null)}
                            onConfirm={() => {
                                const targetId = pendingDeleteTask.id;
                                setPendingDeleteTask(null);
                                handleDeleteTask(targetId);
                            }}
                        />
                    )}

                    {/* Keyboard shortcuts modal */}
                    {showShortcuts && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            <div
                                onClick={() => setShowShortcuts(false)}
                                className="fixed inset-0 bg-zinc-900/40 backdrop-blur-[1px]"
                            />
                            <div className="relative z-10 w-full max-w-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xl space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {t.keyboardShortcuts}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowShortcuts(false)}
                                        className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="space-y-2 text-xs">
                                    {[
                                        { key: "Ctrl K", desc: t.scCommandPalette },
                                        { key: "N", desc: t.scNewTask },
                                        { key: "/", desc: t.scSearch },
                                        { key: "1", desc: t.scListView },
                                        { key: "2", desc: t.scKanbanView },
                                        { key: "3", desc: t.scCalendarView },
                                        { key: "4", desc: t.scGanttView },
                                        { key: "?", desc: t.scToggleShortcuts },
                                        { key: "Esc", desc: t.scClose },
                                    ].map((item) => (
                                        <div
                                            key={item.key}
                                            className="flex items-center justify-between text-zinc-600 dark:text-zinc-300"
                                        >
                                            <span>{item.desc}</span>
                                            <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-mono text-[11px] text-zinc-700 dark:text-zinc-200">
                                                {item.key}
                                            </kbd>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    {toast && (
                        <Toast toast={toast} onDismiss={() => setToast(null)} />
                    )}

                    <CommandPalette
                        open={commandOpen}
                        tasks={tasks}
                        isDark={isDark}
                        pondEnabled={pondOn}
                        soundOn={soundOn}
                        onClose={() => setCommandOpen(false)}
                        onSelectTask={(task) => setSelectedTaskId(task.id)}
                        onSelectView={(view) => {
                            setActiveView(view);
                            setFilter("all");
                        }}
                        onSelectLayout={(layout) => setLayoutView(layout)}
                        onNewTask={() => {
                            setShowOptions(true);
                            window.setTimeout(() => titleInputRef.current?.focus(), 20);
                        }}
                        onToggleTheme={onToggleTheme}
                        onTogglePond={() => {
                            const next = !pondOn;
                            setPondOn(next);
                            localStorage.setItem("goldiedo_pond_enabled", String(next));
                            showToast(next ? "Aquarium background on" : "Zen focus mode on");
                        }}
                        onToggleSound={() => {
                            const next = !soundOn;
                            setSoundOn(next);
                            setSoundEnabled(next);
                            if (next) playBubblePop();
                        }}
                    />

                    <CelebrationBubbles active={celebrating} />

                    {focusPhase && (
                        <FocusOverlay
                            initialPhase={focusPhase}
                            onSessionComplete={(completedPhase) => {
                                triggerCelebration(
                                    completedPhase === "focus"
                                        ? t.toastFocusDone
                                        : t.toastBreakDone
                                );
                            }}
                            onClose={() => setFocusPhase(null)}
                        />
                    )}
                </div>
            </main>
        </div>
    );
}