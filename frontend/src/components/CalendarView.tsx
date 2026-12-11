import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Task, TaskPriority } from "../types";
import { isTaskOverdue } from "../utils/date";

interface CalendarViewProps {
    tasks: Task[];
    onSelectTask: (task: Task) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const PRIORITY_DOTS: Record<TaskPriority, string> = {
    low: "bg-sky-500",
    medium: "bg-amber-500",
    high: "bg-rose-500",
};

function dateKey(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarView({ tasks, onSelectTask }: CalendarViewProps) {
    const today = new Date();
    const [currentMonth, setCurrentMonth] = useState(
        () => new Date(today.getFullYear(), today.getMonth(), 1)
    );

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const todayKey = dateKey(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    // Group scheduled tasks by local YYYY-MM-DD of their due_date
    const { tasksByDay, unscheduledTasks } = useMemo(() => {
        const map = new Map<string, Task[]>();
        const unscheduled: Task[] = [];

        for (const task of tasks) {
            if (!task.due_date) {
                unscheduled.push(task);
                continue;
            }
            const d = new Date(task.due_date);
            const key = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
            const existing = map.get(key) ?? [];
            existing.push(task);
            map.set(key, existing);
        }

        return { tasksByDay: map, unscheduledTasks: unscheduled };
    }, [tasks]);

    // Build 42 calendar cells (6 weeks, Monday-first)
    const cells = useMemo(() => {
        const firstDayOfMonth = new Date(year, month, 1);
        // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
        const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
        const startDate = new Date(year, month, 1 - startOffset);

        return Array.from({ length: 42 }, (_, idx) => {
            const d = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate() + idx
            );
            return {
                date: d,
                key: dateKey(d.getFullYear(), d.getMonth(), d.getDate()),
                inCurrentMonth: d.getMonth() === month,
            };
        });
    }, [year, month]);

    const monthLabel = currentMonth.toLocaleString(undefined, {
        month: "long",
        year: "numeric",
    });

    return (
        <div className="space-y-4">
            {/* Month navigation header */}
            <div className="bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {monthLabel}
                    </h2>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentMonth(
                                    new Date(today.getFullYear(), today.getMonth(), 1)
                                )
                            }
                            className="px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 rounded-md transition cursor-pointer"
                        >
                            Today
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentMonth(new Date(year, month - 1, 1))
                            }
                            aria-label="Previous month"
                            className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentMonth(new Date(year, month + 1, 1))
                            }
                            aria-label="Next month"
                            className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Weekday headers */}
                <div className="grid grid-cols-7 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                    {WEEKDAYS.map((day) => (
                        <div
                            key={day}
                            className="px-2.5 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* Day grid */}
                <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {cells.map((cell) => {
                        const dayTasks = tasksByDay.get(cell.key) ?? [];
                        const isToday = cell.key === todayKey;

                        return (
                            <div
                                key={cell.key}
                                className={`min-h-[104px] p-2 flex flex-col gap-1 ${
                                    cell.inCurrentMonth
                                        ? "bg-white/80 dark:bg-zinc-900/70"
                                        : "bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 dark:text-zinc-600"
                                }`}
                            >
                                <div className="flex items-center justify-between mb-0.5">
                                    <span
                                        className={`text-xs font-medium w-6 h-6 rounded-full flex items-center justify-center ${
                                            isToday
                                                ? "bg-amber-500 text-white"
                                                : cell.inCurrentMonth
                                                  ? "text-zinc-700 dark:text-zinc-300"
                                                  : "text-zinc-400 dark:text-zinc-600"
                                        }`}
                                    >
                                        {cell.date.getDate()}
                                    </span>
                                </div>

                                <div className="space-y-1 overflow-y-auto max-h-[82px]">
                                    {dayTasks.map((task) => {
                                        const isDone = task.status === "done";
                                        const overdue = isTaskOverdue(
                                            task.due_date,
                                            task.status
                                        );

                                        return (
                                            <button
                                                key={task.id}
                                                type="button"
                                                onClick={() => onSelectTask(task)}
                                                title={task.title}
                                                className={`w-full text-left px-1.5 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 truncate transition cursor-pointer ${
                                                    isDone
                                                        ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 line-through"
                                                        : overdue
                                                          ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25"
                                                          : "bg-zinc-100/90 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-amber-50 dark:hover:bg-amber-500/20 hover:text-amber-900 dark:hover:text-amber-200"
                                                }`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                        PRIORITY_DOTS[task.priority]
                                                    }`}
                                                />
                                                <span className="truncate">{task.title}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Unscheduled tasks tray */}
            {unscheduledTasks.length > 0 && (
                <div className="bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-xs space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        No deadline ({unscheduledTasks.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {unscheduledTasks.map((task) => (
                            <button
                                key={task.id}
                                type="button"
                                onClick={() => onSelectTask(task)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-500/20 border border-zinc-200/80 dark:border-zinc-700 hover:border-amber-200 dark:hover:border-amber-500/40 text-xs text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                        PRIORITY_DOTS[task.priority]
                                    }`}
                                />
                                <span
                                    className={
                                        task.status === "done"
                                            ? "line-through text-zinc-400"
                                            : ""
                                    }
                                >
                                    {task.title}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
