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

export type SmartView = "all" | "today" | "upcoming" | "overdue" | "completed";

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
    counts: SmartViewCounts;
    onSelectView: (view: SmartView) => void;
    onLogout: () => void;
}

export function Sidebar({
    user,
    activeView,
    counts,
    onSelectView,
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

    const goldieMessage =
        counts.overdue > 0
            ? `You have ${counts.overdue} overdue ${counts.overdue === 1 ? "task" : "tasks"}. Let's catch up!`
            : counts.today > 0
              ? `${counts.today} ${counts.today === 1 ? "task" : "tasks"} due today. Stay focused!`
              : counts.all === 0
                ? "Fresh bowl! Add your first task."
                : "All caught up! Goldie can swim in peace.";

    return (
        <aside className="w-60 shrink-0 bg-white border-r border-zinc-200/80 flex flex-col h-screen select-none">
            {/* Brand header */}
            <div className="h-14 px-4 flex items-center gap-2.5 border-b border-zinc-100">
                <div className="w-7 h-7 rounded-md bg-amber-500 text-white flex items-center justify-center">
                    <Fish className="w-4 h-4" />
                </div>
                <span className="font-semibold text-sm tracking-tight text-zinc-900">
                    GoldieDo
                </span>
            </div>

            {/* Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
                <div>
                    <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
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
                                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition cursor-pointer ${
                                        isActive
                                            ? "bg-zinc-100 text-zinc-900 font-medium"
                                            : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon
                                            className={`w-4 h-4 ${
                                                item.danger
                                                    ? "text-rose-500"
                                                    : isActive
                                                      ? "text-amber-500"
                                                      : "text-zinc-400"
                                            }`}
                                        />
                                        {item.label}
                                    </span>
                                    <span
                                        className={`text-xs px-1.5 py-0.5 rounded-md ${
                                            item.danger
                                                ? "bg-rose-50 text-rose-600 font-medium"
                                                : "text-zinc-400"
                                        }`}
                                    >
                                        {item.count}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Layout switcher preview (Phase 3 ready) */}
                <div>
                    <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                        Views
                    </p>
                    <div className="space-y-0.5">
                        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg text-sm bg-zinc-100 text-zinc-900 font-medium">
                            <span className="flex items-center gap-2.5">
                                <ListTodo className="w-4 h-4 text-amber-500" />
                                List
                            </span>
                        </div>
                        {[
                            { label: "Kanban", icon: Kanban },
                            { label: "Calendar", icon: Calendar },
                            { label: "Gantt", icon: GanttChartSquare },
                        ].map((view) => {
                            const Icon = view.icon;
                            return (
                                <div
                                    key={view.label}
                                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-sm text-zinc-400 cursor-not-allowed"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon className="w-4 h-4 text-zinc-300" />
                                        {view.label}
                                    </span>
                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-400">
                                        Soon
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Goldie assistant card (ready for goldfish GIF/animation later) */}
            <div className="px-3 pb-3">
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/60">
                    <div className="flex items-center gap-2 mb-1">
                        <Fish className="w-3.5 h-3.5 text-amber-600" />
                        <span className="text-xs font-semibold text-amber-900">
                            Goldie
                        </span>
                    </div>
                    <p className="text-xs text-amber-800/80 leading-relaxed">
                        {goldieMessage}
                    </p>
                </div>
            </div>

            {/* User footer */}
            <div className="px-3 py-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-zinc-900 text-white text-xs font-medium flex items-center justify-center shrink-0 uppercase">
                        {user.username.charAt(0)}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">
                            {user.username}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                            {user.email}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onLogout}
                    title="Sign out"
                    aria-label="Sign out"
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer shrink-0"
                >
                    <LogOut className="w-4 h-4" />
                </button>
            </div>
        </aside>
    );
}
