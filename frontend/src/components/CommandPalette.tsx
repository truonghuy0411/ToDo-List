import { useEffect, useMemo, useRef, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    GanttChartSquare,
    Kanban,
    ListTodo,
    Moon,
    Plus,
    Search,
    Sun,
    Volume2,
    VolumeX,
    Waves,
} from "lucide-react";
import { useI18n } from "../i18n";
import type { Task } from "../types";
import type { LayoutView, SmartView } from "./Sidebar";

interface CommandItem {
    id: string;
    group: "Actions" | "Views" | "Tasks";
    label: string;
    hint?: string;
    icon: typeof Search;
    onSelect: () => void;
}

interface CommandPaletteProps {
    open: boolean;
    tasks: Task[];
    isDark: boolean;
    pondEnabled: boolean;
    soundOn: boolean;
    onClose: () => void;
    onSelectTask: (task: Task) => void;
    onSelectView: (view: SmartView) => void;
    onSelectLayout: (layout: LayoutView) => void;
    onNewTask: () => void;
    onToggleTheme: () => void;
    onTogglePond: () => void;
    onToggleSound: () => void;
}

export function CommandPalette({
    open,
    tasks,
    isDark,
    pondEnabled,
    soundOn,
    onClose,
    onSelectTask,
    onSelectView,
    onSelectLayout,
    onNewTask,
    onToggleTheme,
    onTogglePond,
    onToggleSound,
}: CommandPaletteProps) {
    const { t } = useI18n();
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            setQuery("");
            setActiveIndex(0);
            window.setTimeout(() => inputRef.current?.focus(), 10);
        }
    }, [open]);

    const items = useMemo<CommandItem[]>(() => {
        const q = query.trim().toLowerCase();

        const actions: CommandItem[] = [
            {
                id: "action-new-task",
                group: "Actions",
                label: t.cmdNewTask,
                hint: "N",
                icon: Plus,
                onSelect: () => {
                    onClose();
                    onNewTask();
                },
            },
            {
                id: "action-theme",
                group: "Actions",
                label: isDark ? t.cmdLightMode : t.cmdDarkMode,
                hint: "Theme",
                icon: isDark ? Sun : Moon,
                onSelect: () => {
                    onClose();
                    onToggleTheme();
                },
            },
            {
                id: "action-pond",
                group: "Actions",
                label: pondEnabled ? t.cmdHidePond : t.cmdShowPond,
                hint: "Pond",
                icon: Waves,
                onSelect: () => {
                    onClose();
                    onTogglePond();
                },
            },
            {
                id: "action-sound",
                group: "Actions",
                label: soundOn ? t.cmdMuteSound : t.cmdEnableSound,
                hint: "Audio",
                icon: soundOn ? VolumeX : Volume2,
                onSelect: () => {
                    onClose();
                    onToggleSound();
                },
            },
        ];

        const views: CommandItem[] = [
            {
                id: "view-list",
                group: "Views",
                label: t.cmdSwitchList,
                hint: "1",
                icon: ListTodo,
                onSelect: () => {
                    onSelectLayout("list");
                    onClose();
                },
            },
            {
                id: "view-kanban",
                group: "Views",
                label: t.cmdSwitchKanban,
                hint: "2",
                icon: Kanban,
                onSelect: () => {
                    onSelectLayout("kanban");
                    onClose();
                },
            },
            {
                id: "view-calendar",
                group: "Views",
                label: t.cmdSwitchCalendar,
                hint: "3",
                icon: Calendar,
                onSelect: () => {
                    onSelectLayout("calendar");
                    onClose();
                },
            },
            {
                id: "view-gantt",
                group: "Views",
                label: t.cmdSwitchGantt,
                hint: "4",
                icon: GanttChartSquare,
                onSelect: () => {
                    onSelectLayout("gantt");
                    onClose();
                },
            },
            {
                id: "smart-today",
                group: "Views",
                label: t.cmdFilterToday,
                icon: Sun,
                onSelect: () => {
                    onSelectView("today");
                    onClose();
                },
            },
            {
                id: "smart-completed",
                group: "Views",
                label: t.cmdFilterCompleted,
                icon: CheckCircle2,
                onSelect: () => {
                    onSelectView("completed");
                    onClose();
                },
            },
        ];

        const matchingTasks: CommandItem[] = tasks
            .filter(
                (t) =>
                    !q ||
                    t.title.toLowerCase().includes(q) ||
                    (t.description && t.description.toLowerCase().includes(q))
            )
            .slice(0, 8)
            .map((t) => ({
                id: `task-${t.id}`,
                group: "Tasks",
                label: t.title,
                hint: t.status === "done" ? "Done" : t.priority,
                icon: CheckCircle2,
                onSelect: () => {
                    onSelectTask(t);
                    onClose();
                },
            }));

        const filterList = (list: CommandItem[]) =>
            !q ? list : list.filter((i) => i.label.toLowerCase().includes(q));

        return [...matchingTasks, ...filterList(actions), ...filterList(views)];
    }, [
        query,
        tasks,
        isDark,
        pondEnabled,
        soundOn,
        onClose,
        onNewTask,
        onSelectLayout,
        onSelectTask,
        onSelectView,
        onTogglePond,
        onToggleSound,
        onToggleTheme,
        t,
    ]);

    useEffect(() => {
        setActiveIndex(0);
    }, [query]);

    if (!open) return null;

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === "Escape") {
            e.preventDefault();
            onClose();
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) =>
                items.length ? (prev - 1 + items.length) % items.length : 0
            );
        } else if (e.key === "Enter" && items[activeIndex]) {
            e.preventDefault();
            items[activeIndex].onSelect();
        }
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4"
            onKeyDown={handleKeyDown}
        >
            <div
                onClick={onClose}
                className="fixed inset-0 bg-zinc-950/35 backdrop-blur-[2px] animate-fade-in"
            />

            <div className="relative z-10 w-full max-w-lg bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200/90 dark:border-zinc-700/80 rounded-2xl shadow-2xl overflow-hidden animate-toast-in">
                {/* Search input */}
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800">
                    <Search className="w-4 h-4 text-amber-500 shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t.commandPlaceholder}
                        className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                    />
                    <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                        ESC
                    </kbd>
                </div>

                {/* Results */}
                <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                    {items.length === 0 ? (
                        <div className="py-10 text-center text-xs text-zinc-400">
                            {t.noCommandMatch}
                        </div>
                    ) : (
                        items.map((item, idx) => {
                            const Icon = item.icon;
                            const isSelected = idx === activeIndex;
                            const prevGroup = idx > 0 ? items[idx - 1].group : null;
                            const showGroupHeader = item.group !== prevGroup;

                            return (
                                <div key={item.id}>
                                    {showGroupHeader && (
                                        <p className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                                            {item.group === "Actions"
                                                ? t.groupActions
                                                : item.group === "Views"
                                                  ? t.groupViews
                                                  : t.groupTasks}
                                        </p>
                                    )}
                                    <button
                                        type="button"
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={item.onSelect}
                                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm transition cursor-pointer ${
                                            isSelected
                                                ? "bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200"
                                                : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70"
                                        }`}
                                    >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                            <Icon
                                                className={`w-4 h-4 shrink-0 ${
                                                    isSelected
                                                        ? "text-amber-500"
                                                        : "text-zinc-400 dark:text-zinc-500"
                                                }`}
                                            />
                                            <span className="truncate font-medium">
                                                {item.label}
                                            </span>
                                        </span>
                                        {item.hint && (
                                            <span className="text-[11px] font-mono capitalize px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 shrink-0">
                                                {item.hint}
                                            </span>
                                        )}
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer hints */}
                <div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="flex items-center gap-3">
                        <span>
                            <kbd className="font-mono text-zinc-500 dark:text-zinc-300">↑↓</kbd>{" "}
                            navigate
                        </span>
                        <span>
                            <kbd className="font-mono text-zinc-500 dark:text-zinc-300">↵</kbd>{" "}
                            select
                        </span>
                    </span>
                    <span>GoldieDo Quick Command</span>
                </div>
            </div>
        </div>
    );
}
