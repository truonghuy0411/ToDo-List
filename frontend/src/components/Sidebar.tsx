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
    Sun,
} from "lucide-react";
import type { User } from "../types";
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

interface SidebarProps {
    user: User;
    activeView: SmartView;
    layoutView: LayoutView;
    counts: SmartViewCounts;
    onSelectView: (view: SmartView) => void;
    onSelectLayout: (layout: LayoutView) => void;
    onLogout: () => void;
}

export function Sidebar({
    user,
    activeView,
    layoutView,
    counts,
    onSelectView,
    onSelectLayout,
    onLogout,
}: SidebarProps) {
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

    const goldieMessage =
        counts.overdue > 0
            ? `Grr! ${counts.overdue} overdue ${counts.overdue === 1 ? "task" : "tasks"} waiting!`
            : counts.today > 0
              ? `${counts.today} ${counts.today === 1 ? "task" : "tasks"} due today. Stay sharp!`
              : counts.all === 0
                ? "Fresh bowl! Add your first task."
                : "All caught up! Goldie is swimming happy.";

    return (
        <aside className="relative z-20 w-60 shrink-0 bg-white/95 dark:bg-zinc-950/95 border-r border-zinc-200/80 dark:border-zinc-800/80 flex flex-col h-screen select-none backdrop-blur-sm">
            {/* Clean brand header */}
            <div className="h-14 px-4 flex items-center gap-2.5 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="w-7 h-7 rounded-md bg-amber-500 text-white flex items-center justify-center shadow-xs">
                    <Fish className="w-4 h-4" />
                </div>
                <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100">
                    GoldieDo
                </span>
            </div>

            {/* Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                <div>
                    <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Workspace
                    </p>
                    <nav className="space-y-0.5">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeView === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => onSelectView(item.id)}
                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-sm transition cursor-pointer ${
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
                                        {item.label}
                                    </span>
                                    <span
                                        className={`text-xs px-1.5 py-0.5 rounded-md ${
                                            item.danger
                                                ? "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-medium"
                                                : "text-zinc-400 dark:text-zinc-500"
                                        }`}
                                    >
                                        {item.count}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Layout switcher */}
                <div>
                    <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Views
                    </p>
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
                                    onClick={() => onSelectLayout(view.id)}
                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-sm transition cursor-pointer ${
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
                                        {view.label}
                                    </span>
                                    <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200/70 dark:border-zinc-700/70">
                                        {view.shortcut}
                                    </kbd>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mini Pomodoro Focus Timer */}
                <FocusTimer />
            </div>

            {/* Animated Goldie assistant card */}
            <div className="px-3 pb-3">
                <div
                    className={`p-2.5 rounded-xl border transition-colors ${
                        goldieMood === "angry"
                            ? "bg-rose-50/85 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60"
                            : "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/60 dark:border-amber-800/50"
                    }`}
                >
                    <div className="flex items-center gap-2">
                        <GoldieMascot mood={goldieMood} size="sm" />
                        <div className="min-w-0">
                            <p
                                className={`text-xs font-semibold ${
                                    goldieMood === "angry"
                                        ? "text-rose-800 dark:text-rose-300"
                                        : "text-amber-900 dark:text-amber-300"
                                }`}
                            >
                                {goldieMood === "angry" ? "Angry Goldie" : "Goldie"}
                            </p>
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
                    </div>
                </div>
            </div>

            {/* User footer */}
            <div className="px-3 py-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-amber-500 text-white text-xs font-medium flex items-center justify-center shrink-0 uppercase">
                        {user.username.charAt(0)}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {user.username}
                        </p>
                        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
                            {user.email}
                        </p>
                    </div>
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
}
