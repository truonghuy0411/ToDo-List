import { useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    Calendar,
    CalendarClock,
    CheckCircle2,
    Fish,
    GanttChartSquare,
    Inbox,
    Kanban,
    ListTodo,
    LogOut,
    PanelLeftClose,
    PanelLeftOpen,
    Sparkles,
    Sun,
    X,
} from "lucide-react";
import type { User } from "../types";
import { playBubblePop } from "../utils/sound";
import { FocusTimer } from "./FocusTimer";
import { GoldieMascot, type GoldieMood } from "./GoldieMascot";

export type SmartView = "all" | "today" | "upcoming" | "overdue" | "completed";
export type LayoutView = "list" | "kanban" | "calendar" | "gantt";

export interface SmartViewCounts {
    all: number;
    today: number;
    upcoming: number;
    overdue: number;
    completed: number;
}

const GOLDIE_QUIPS = [
    "Blub blub! One small task at a time.",
    "You've got this! Goldie believes in you.",
    "Keep swimming — momentum beats perfection!",
    "Take a sip of water and crush the next task!",
    "Goldie sends lucky bubbles your way!",
    "Short focus sprints make big goals tiny.",
];

interface SidebarProps {
    user: User;
    activeView: SmartView;
    layoutView: LayoutView;
    counts: SmartViewCounts;
    collapsed: boolean;
    mobileOpen: boolean;
    onToggleCollapse: () => void;
    onCloseMobile: () => void;
    onSelectView: (view: SmartView) => void;
    onSelectLayout: (layout: LayoutView) => void;
    onFocusComplete: (mode: "focus" | "break") => void;
    onLogout: () => void;
}

export function Sidebar({
    user,
    activeView,
    layoutView,
    counts,
    collapsed,
    mobileOpen,
    onToggleCollapse,
    onCloseMobile,
    onSelectView,
    onSelectLayout,
    onFocusComplete,
    onLogout,
}: SidebarProps) {
    const [customQuip, setCustomQuip] = useState<string | null>(null);
    const [goldieBoop, setGoldieBoop] = useState(false);
    const quipIndexRef = useRef(0);
    const quipTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (quipTimerRef.current !== null) {
                window.clearTimeout(quipTimerRef.current);
            }
        };
    }, []);

    function handlePokeGoldie() {
        playBubblePop();
        setGoldieBoop(true);
        const nextQuip = GOLDIE_QUIPS[quipIndexRef.current % GOLDIE_QUIPS.length];
        quipIndexRef.current += 1;
        setCustomQuip(nextQuip);

        window.setTimeout(() => setGoldieBoop(false), 420);
        if (quipTimerRef.current !== null) {
            window.clearTimeout(quipTimerRef.current);
        }
        quipTimerRef.current = window.setTimeout(() => {
            setCustomQuip(null);
        }, 4200);
    }

    const navItems: {
        id: SmartView;
        label: string;
        icon: typeof Inbox;
        count: number;
        danger?: boolean;
    }[] = [
        { id: "all", label: "All Tasks", icon: Inbox, count: counts.all },
        { id: "today", label: "Today", icon: Sun, count: counts.today },
        { id: "upcoming", label: "Upcoming", icon: CalendarClock, count: counts.upcoming },
        {
            id: "overdue",
            label: "Overdue",
            icon: AlertCircle,
            count: counts.overdue,
            danger: counts.overdue > 0,
        },
        { id: "completed", label: "Completed", icon: CheckCircle2, count: counts.completed },
    ];

    const goldieMood: GoldieMood =
        counts.overdue > 0 ? "angry" : counts.today > 0 ? "focused" : "happy";

    const defaultGoldieMessage =
        counts.overdue > 0
            ? `Grr! ${counts.overdue} overdue ${counts.overdue === 1 ? "task" : "tasks"} waiting!`
            : counts.today > 0
              ? `${counts.today} ${counts.today === 1 ? "task" : "tasks"} due today. Stay sharp!`
              : counts.all === 0
                ? "Fresh bowl! Add your first task."
                : "All caught up! Goldie is swimming happy.";

    const goldieMessage = customQuip ?? defaultGoldieMessage;

    const sidebarContent = (isCompact: boolean) => (
        <aside
            className={`relative z-30 shrink-0 bg-white/90 dark:bg-zinc-950/90 border-r border-zinc-200/80 dark:border-zinc-800/80 flex flex-col h-screen select-none backdrop-blur-md transition-[width] duration-200 ease-out ${
                isCompact ? "w-[72px]" : "w-60"
            }`}
        >
            {/* Brand header */}
            <div
                className={`h-14 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center ${
                    isCompact ? "justify-center px-2" : "justify-between px-4"
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
                        <Fish className="w-4 h-4" />
                    </div>
                    {!isCompact && (
                        <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                            GoldieDo
                        </span>
                    )}
                </div>

                {/* Desktop collapse button */}
                {!isCompact && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        title="Collapse sidebar"
                        aria-label="Collapse sidebar"
                        className="hidden lg:inline-flex p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                    >
                        <PanelLeftClose className="w-4 h-4" />
                    </button>
                )}

                {/* Mobile close button */}
                <button
                    type="button"
                    onClick={onCloseMobile}
                    aria-label="Close navigation"
                    className="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Expand button when collapsed on desktop */}
            {isCompact && (
                <div className="hidden lg:flex justify-center pt-2.5">
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        title="Expand sidebar"
                        aria-label="Expand sidebar"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                    >
                        <PanelLeftOpen className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Navigation */}
            <div className={`flex-1 overflow-y-auto py-4 space-y-5 ${isCompact ? "px-2" : "px-3"}`}>
                <div>
                    {!isCompact && (
                        <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                            Workspace
                        </p>
                    )}
                    <nav className="space-y-0.5" aria-label="Task filters">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeView === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    title={isCompact ? `${item.label} (${item.count})` : undefined}
                                    onClick={() => {
                                        onSelectView(item.id);
                                        onCloseMobile();
                                    }}
                                    className={`w-full flex items-center rounded-lg text-sm transition cursor-pointer ${
                                        isCompact
                                            ? "justify-center py-2 relative"
                                            : "justify-between px-2.5 py-1.5"
                                    } ${
                                        isActive
                                            ? "bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 font-medium"
                                            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon
                                            className={`w-4 h-4 ${
                                                item.danger
                                                    ? "text-rose-500"
                                                    : isActive
                                                      ? "text-amber-500"
                                                      : "text-zinc-400 dark:text-zinc-500"
                                            }`}
                                        />
                                        {!isCompact && item.label}
                                    </span>
                                    {!isCompact ? (
                                        <span
                                            className={`text-xs px-1.5 py-0.5 rounded-md ${
                                                item.danger
                                                    ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-medium"
                                                    : "text-zinc-400 dark:text-zinc-500"
                                            }`}
                                        >
                                            {item.count}
                                        </span>
                                    ) : (
                                        item.danger && (
                                            <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-rose-500" />
                                        )
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Layout switcher */}
                <div>
                    {!isCompact && (
                        <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                            Views
                        </p>
                    )}
                    <div className="space-y-0.5">
                        {(
                            [
                                { id: "list", label: "List", icon: ListTodo, shortcut: "1" },
                                { id: "kanban", label: "Kanban", icon: Kanban, shortcut: "2" },
                                { id: "calendar", label: "Calendar", icon: Calendar, shortcut: "3" },
                                { id: "gantt", label: "Gantt", icon: GanttChartSquare, shortcut: "4" },
                            ] as const
                        ).map((view) => {
                            const Icon = view.icon;
                            const isActive = layoutView === view.id;

                            return (
                                <button
                                    key={view.id}
                                    type="button"
                                    title={isCompact ? `${view.label} (${view.shortcut})` : undefined}
                                    onClick={() => {
                                        onSelectLayout(view.id);
                                        onCloseMobile();
                                    }}
                                    className={`w-full flex items-center rounded-lg text-sm transition cursor-pointer ${
                                        isCompact ? "justify-center py-2" : "justify-between px-2.5 py-1.5"
                                    } ${
                                        isActive
                                            ? "bg-zinc-100 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100 font-medium"
                                            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon
                                            className={`w-4 h-4 ${
                                                isActive
                                                    ? "text-amber-500"
                                                    : "text-zinc-400 dark:text-zinc-500"
                                            }`}
                                        />
                                        {!isCompact && view.label}
                                    </span>
                                    {!isCompact && (
                                        <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200/70 dark:border-zinc-700/70">
                                            {view.shortcut}
                                        </kbd>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mini Pomodoro Focus Timer (expanded only) */}
                {!isCompact && <FocusTimer onSessionComplete={onFocusComplete} />}
            </div>

            {/* Interactive Goldie assistant card */}
            <div className={isCompact ? "px-2 pb-3 flex justify-center" : "px-3 pb-3"}>
                <button
                    type="button"
                    onClick={handlePokeGoldie}
                    title="Click Goldie for a pep talk!"
                    className={`w-full text-left rounded-xl border transition-all cursor-pointer active:scale-[0.98] ${
                        isCompact ? "p-1.5 flex items-center justify-center" : "p-2.5"
                    } ${
                        goldieMood === "angry"
                            ? "bg-rose-50/85 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 hover:border-rose-300 dark:hover:border-rose-700"
                            : "bg-amber-50/75 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-800/50 hover:border-amber-300 dark:hover:border-amber-700"
                    }`}
                >
                    <div className={`flex items-center ${isCompact ? "justify-center" : "gap-2"}`}>
                        <div className={goldieBoop ? "animate-goldie-boop" : ""}>
                            <GoldieMascot mood={goldieMood} size="sm" />
                        </div>
                        {!isCompact && (
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                    <p
                                        className={`text-xs font-semibold ${
                                            goldieMood === "angry"
                                                ? "text-rose-800 dark:text-rose-300"
                                                : "text-amber-900 dark:text-amber-300"
                                        }`}
                                    >
                                        {goldieMood === "angry" ? "Angry Goldie" : "Goldie"}
                                    </p>
                                    <Sparkles className="w-3 h-3 text-amber-500/70 shrink-0" />
                                </div>
                                <p
                                    className={`text-[11px] leading-snug mt-0.5 ${
                                        goldieMood === "angry"
                                            ? "text-rose-700/90 dark:text-rose-300/80"
                                            : "text-amber-800/80 dark:text-amber-200/75"
                                    }`}
                                >
                                    {goldieMessage}
                                </p>
                            </div>
                        )}
                    </div>
                </button>
            </div>

            {/* User footer */}
            <div
                className={`border-t border-zinc-100 dark:border-zinc-800/80 flex items-center ${
                    isCompact ? "flex-col gap-2 py-3 px-2" : "justify-between gap-2 px-3 py-3"
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        title={`${user.username} (${user.email})`}
                        className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-amber-500 text-white text-xs font-medium flex items-center justify-center shrink-0 uppercase"
                    >
                        {user.username.charAt(0)}
                    </div>
                    {!isCompact && (
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                {user.username}
                            </p>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
                                {user.email}
                            </p>
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    onClick={onLogout}
                    title="Sign out"
                    aria-label="Sign out"
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer shrink-0"
                >
                    <LogOut className="w-4 h-4" />
                </button>
            </div>
        </aside>
    );

    return (
        <>
            {/* Desktop sidebar */}
            <div className="hidden lg:block">{sidebarContent(collapsed)}</div>

            {/* Mobile slide-over drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div
                        onClick={onCloseMobile}
                        className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in"
                    />
                    <div className="relative z-10 animate-slide-in-left">
                        {sidebarContent(false)}
                    </div>
                </div>
            )}
        </>
    );
}
