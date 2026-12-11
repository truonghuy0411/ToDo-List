import { useEffect, useState, type FormEvent } from "react";
import {
    ArrowUpDown,
    Calendar,
    Check,
    Clock,
    Loader2,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import type { Task, TaskPriority, TaskStatus, User } from "../types";
import {
    DUE_PRESETS,
    formatDateTime,
    getPresetDueDate,
    isDueToday,
    isDueUpcoming,
    isTaskOverdue,
} from "../utils/date";
import { ConfirmDialog } from "./ConfirmDialog";
import { Sidebar, type SmartView } from "./Sidebar";
import { TaskDetailDrawer } from "./TaskDetailDrawer";

type FilterStatus = "all" | TaskStatus;
type SortOption = "newest" | "due_soonest" | "priority_high";

interface TaskBoardProps {
    user: User;
    onLogout: () => void;
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
    high: 3,
    medium: 2,
    low: 1,
};

const SMART_VIEW_TITLES: Record<SmartView, string> = {
    all: "All Tasks",
    today: "Today",
    upcoming: "Upcoming",
    overdue: "Overdue",
    completed: "Completed",
};

const PRIORITY_STYLES: Record<TaskPriority, { dot: string; label: string }> = {
    low: { dot: "bg-zinc-400", label: "Low" },
    medium: { dot: "bg-amber-500", label: "Medium" },
    high: { dot: "bg-rose-500", label: "High" },
};

const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: "To do",
    in_progress: "In progress",
    done: "Done",
};

export function TaskBoard({ user, onLogout }: TaskBoardProps) {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeView, setActiveView] = useState<SmartView>("all");
    const [filter, setFilter] = useState<FilterStatus>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState<TaskPriority>("medium");
    const [dueDate, setDueDate] = useState("");
    const [showOptions, setShowOptions] = useState(false);
    const [submitting, setSubmitting] = useState(false);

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
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create task");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleStatusChange(taskId: number, newStatus: TaskStatus) {
        setError(null);
        try {
            const data = await apiRequest<{ task: Task }>(`/tasks/${taskId}`, {
                method: "PATCH",
                body: JSON.stringify({ status: newStatus }),
            });

            setTasks((prev) =>
                prev.map((task) => (task.id === taskId ? data.task : task))
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to update task");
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
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete task");
        }
    }

    const smartViewCounts = {
        all: tasks.length,
        today: tasks.filter((t) => t.status !== "done" && isDueToday(t.due_date)).length,
        upcoming: tasks.filter((t) => isDueUpcoming(t.due_date, t.status)).length,
        overdue: tasks.filter((t) => isTaskOverdue(t.due_date, t.status)).length,
        completed: tasks.filter((t) => t.status === "done").length,
    };

    const viewTasks = tasks.filter((t) => {
        if (activeView === "today") return t.status !== "done" && isDueToday(t.due_date);
        if (activeView === "upcoming") return isDueUpcoming(t.due_date, t.status);
        if (activeView === "overdue") return isTaskOverdue(t.due_date, t.status);
        if (activeView === "completed") return t.status === "done";
        return true;
    });

    const counts = {
        all: viewTasks.length,
        todo: viewTasks.filter((t) => t.status === "todo").length,
        in_progress: viewTasks.filter((t) => t.status === "in_progress").length,
        done: viewTasks.filter((t) => t.status === "done").length,
    };

    const normalizedSearch = searchQuery.trim().toLowerCase();

    const filteredTasks = viewTasks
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
                return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
            }
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

    return (
        <div className="flex h-screen overflow-hidden bg-zinc-50 text-zinc-900">
            <Sidebar
                user={user}
                activeView={activeView}
                counts={smartViewCounts}
                onSelectView={(view) => {
                    setActiveView(view);
                    setFilter("all");
                }}
                onLogout={onLogout}
            />

            <main className="flex-1 overflow-y-auto">
                <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
                    {/* Heading + Search & Sort toolbar */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                                {SMART_VIEW_TITLES[activeView]}
                            </h1>
                            <p className="text-sm text-zinc-500 mt-0.5">
                                {counts.done} of {counts.all} completed
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Search input */}
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search tasks..."
                                    className="w-48 sm:w-56 pl-8 pr-7 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        aria-label="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Sort selector */}
                            <div className="inline-flex items-center gap-1.5 bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5">
                                <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                                    aria-label="Sort tasks"
                                    className="text-xs text-zinc-700 bg-transparent focus:outline-none cursor-pointer"
                                >
                                    <option value="newest">Newest first</option>
                                    <option value="due_soonest">Due soonest</option>
                                    <option value="priority_high">Priority: High → Low</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Status filter pills */}
                    {activeView !== "completed" && (
                        <div className="inline-flex items-center p-1 bg-zinc-200/60 rounded-lg">
                            {(["all", "todo", "in_progress", "done"] as FilterStatus[]).map(
                                (tab) => {
                                    const active = filter === tab;
                                    return (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setFilter(tab)}
                                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${active
                                                ? "bg-white text-zinc-900 shadow-xs"
                                                : "text-zinc-600 hover:text-zinc-900"
                                                }`}
                                        >
                                            {tab === "all" ? "All" : STATUS_LABELS[tab]}
                                            <span className="ml-1.5 text-zinc-400">{counts[tab]}</span>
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
                className="bg-white border border-zinc-200/80 rounded-xl p-3 shadow-xs space-y-3"
            >
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onFocus={() => setShowOptions(true)}
                        placeholder="Add a new task..."
                        className="flex-1 px-2 py-1.5 text-sm bg-transparent text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !title.trim()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-medium rounded-lg transition cursor-pointer"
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
                    <div className="pt-2.5 border-t border-zinc-100 space-y-2.5">
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 text-xs text-zinc-700 placeholder:text-zinc-400 bg-transparent focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-3 px-2">
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-zinc-500">Priority:</span>
                                <select
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                                    className="text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200/70 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs text-zinc-500">Due:</span>
                                <input
                                    type="datetime-local"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="text-xs text-zinc-700 bg-zinc-100 hover:bg-zinc-200/70 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                />
                                {dueDate ? (
                                    <button
                                        type="button"
                                        onClick={() => setDueDate("")}
                                        className="text-xs text-zinc-500 hover:text-zinc-900 px-1.5 py-0.5 rounded hover:bg-zinc-100 transition cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                ) : (
                                    <span className="text-xs text-zinc-400">No deadline</span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 px-2">
                            <span className="text-[11px] text-zinc-400 mr-0.5">Quick set:</span>
                            {DUE_PRESETS.map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => setDueDate(getPresetDueDate(preset.hours))}
                                    className="px-2 py-0.5 text-[11px] font-medium text-zinc-600 bg-zinc-100 hover:bg-amber-50 hover:text-amber-700 border border-transparent hover:border-amber-200 rounded-md transition cursor-pointer"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </form>

            {loading ? (
                <div className="py-16 flex justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="bg-white border border-dashed border-zinc-200 rounded-xl py-14 text-center">
                    <p className="text-sm font-medium text-zinc-600">No tasks here</p>
                    <p className="text-xs text-zinc-400 mt-1">
                        Add a task above to get started.
                    </p>
                </div>
            ) : (
                <div className="bg-white border border-zinc-200/80 rounded-xl divide-y divide-zinc-100 shadow-xs overflow-hidden">
                    {filteredTasks.map((task) => {
                        const isDone = task.status === "done";
                        const priorityMeta = PRIORITY_STYLES[task.priority];
                        const overdue = isTaskOverdue(task.due_date, task.status);

                        return (
                            <div
                                key={task.id}
                                className="group flex items-start gap-3 px-4 py-3.5 hover:bg-zinc-50/70 transition"
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleStatusChange(task.id, isDone ? "todo" : "done")
                                    }
                                    aria-label="Toggle task status"
                                    className={`mt-0.5 w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 transition cursor-pointer ${isDone
                                        ? "bg-zinc-900 border-zinc-900 text-white"
                                        : "border-zinc-300 hover:border-zinc-500 bg-white"
                                        }`}
                                >
                                    {isDone && <Check className="w-3 h-3 stroke-[2.5]" />}
                                </button>

                                <div
                                    className="flex-1 min-w-0 cursor-pointer"
                                    onClick={() => setSelectedTask(task)}
                                >
                                    <div className="flex items-center gap-2">
                                        <p
                                            className={`text-sm font-medium leading-snug ${isDone ? "line-through text-zinc-400" : "text-zinc-900"
                                                }`}
                                        >
                                            {task.title}
                                        </p>
                                        {task.creator_id !== user.id && (
                                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/80 shrink-0">
                                                Shared
                                            </span>
                                        )}
                                    </div>
                                    {task.description && (
                                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                                            {task.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-zinc-500">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span
                                                className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`}
                                            />
                                            {priorityMeta.label}
                                        </span>

                                        <span className="inline-flex items-center gap-1 text-zinc-400">
                                            <Clock className="w-3 h-3" />
                                            Created {formatDateTime(task.created_at)}
                                        </span>

                                        {task.due_date ? (
                                            <span
                                                className={`inline-flex items-center gap-1 ${overdue ? "text-rose-600 font-medium" : "text-zinc-500"}`}
                                            >
                                                <Calendar className="w-3 h-3" />
                                                Due {formatDateTime(task.due_date)}
                                                {overdue && " (Overdue)"}
                                            </span>
                                        ) : (
                                            <span className="text-zinc-400">No deadline</span>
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
                                        className="text-xs text-zinc-600 bg-zinc-100 hover:bg-zinc-200/70 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>

                                    <select
                                        value={task.status}
                                        onChange={(e) =>
                                            handleStatusChange(task.id, e.target.value as TaskStatus)
                                        }
                                        className="text-xs text-zinc-600 bg-zinc-100 hover:bg-zinc-200/70 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                    >
                                        <option value="todo">To do</option>
                                        <option value="in_progress">In progress</option>
                                        <option value="done">Done</option>
                                    </select>

                                    {task.creator_id === user.id && (
                                        <button
                                            type="button"
                                            onClick={() => setPendingDeleteTask(task)}
                                            aria-label="Delete task"
                                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition cursor-pointer"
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
                            onClose={() => setSelectedTask(null)}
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
                </div>
            </main>
        </div>
    );
}