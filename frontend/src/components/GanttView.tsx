import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Task } from "../types";
import { formatDateTime, isTaskOverdue } from "../utils/date";

interface GanttViewProps {
    tasks: Task[];
    onSelectTask: (task: Task) => void;
}

const TOTAL_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfLocalDay(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function GanttView({ tasks, onSelectTask }: GanttViewProps) {
    const todayStart = startOfLocalDay(new Date());
    const [windowStart, setWindowStart] = useState<Date>(
        () => new Date(todayStart.getTime() - 2 * MS_PER_DAY)
    );

    const days = useMemo(() => {
        return Array.from({ length: TOTAL_DAYS }, (_, idx) => {
            const d = new Date(windowStart.getTime() + idx * MS_PER_DAY);
            return {
                date: d,
                isToday: d.getTime() === todayStart.getTime(),
                isWeekend: d.getDay() === 0 || d.getDay() === 6,
            };
        });
    }, [windowStart, todayStart]);

    const windowStartMs = windowStart.getTime();
    const windowEndMs = windowStartMs + TOTAL_DAYS * MS_PER_DAY;

    const { scheduledTasks, unscheduledTasks } = useMemo(() => {
        const scheduled: Task[] = [];
        const unscheduled: Task[] = [];

        for (const task of tasks) {
            if (task.due_date || task.start_date) {
                scheduled.push(task);
            } else {
                unscheduled.push(task);
            }
        }

        return { scheduledTasks: scheduled, unscheduledTasks: unscheduled };
    }, [tasks]);

    const rangeLabel = `${days[0].date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
    })} – ${days[days.length - 1].date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    })}`;

    return (
        <div className="space-y-4">
            <div className="bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                {/* Toolbar */}
                <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            Timeline ({rangeLabel})
                        </h2>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-zinc-500">
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-zinc-700" />
                                To do
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                In progress
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                Done
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-rose-500" />
                                Overdue
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() =>
                                setWindowStart(
                                    new Date(todayStart.getTime() - 2 * MS_PER_DAY)
                                )
                            }
                            className="px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 rounded-md transition cursor-pointer"
                        >
                            Today
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setWindowStart(
                                    new Date(windowStartMs - 7 * MS_PER_DAY)
                                )
                            }
                            aria-label="Previous week"
                            className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setWindowStart(
                                    new Date(windowStartMs + 7 * MS_PER_DAY)
                                )
                            }
                            aria-label="Next week"
                            className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Gantt table */}
                <div className="overflow-x-auto">
                    <div className="min-w-[760px]">
                        {/* Header row */}
                        <div className="flex border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                            <div className="w-52 shrink-0 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 border-r border-zinc-100 dark:border-zinc-800">
                                Task
                            </div>
                            <div className="flex-1 grid grid-cols-14">
                                {days.map((day) => (
                                    <div
                                        key={day.date.toISOString()}
                                        className={`py-2 text-center border-r border-zinc-100 dark:border-zinc-800 last:border-r-0 ${
                                            day.isToday
                                                ? "bg-amber-50/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold"
                                                : day.isWeekend
                                                  ? "bg-zinc-100/50 dark:bg-zinc-900/80 text-zinc-400 dark:text-zinc-600"
                                                  : "text-zinc-500 dark:text-zinc-400"
                                        }`}
                                    >
                                        <div className="text-[10px] uppercase">
                                            {day.date.toLocaleDateString(undefined, {
                                                weekday: "short",
                                            })}
                                        </div>
                                        <div className="text-xs">
                                            {day.date.getDate()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Task rows */}
                        {scheduledTasks.length === 0 ? (
                            <div className="py-14 text-center text-xs text-zinc-400">
                                No tasks with start or due dates yet. Set dates on a task to see it on the Gantt chart.
                            </div>
                        ) : (
                            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {scheduledTasks.map((task) => {
                                    const rawStart = startOfLocalDay(
                                        new Date(task.start_date ?? task.created_at)
                                    ).getTime();
                                    const rawEndBase = startOfLocalDay(
                                        new Date(task.due_date ?? task.start_date!)
                                    ).getTime();
                                    const rawEnd =
                                        Math.max(rawStart, rawEndBase) + MS_PER_DAY;

                                    const isVisible =
                                        rawEnd > windowStartMs && rawStart < windowEndMs;

                                    const clampedStart = Math.max(rawStart, windowStartMs);
                                    const clampedEnd = Math.min(rawEnd, windowEndMs);

                                    const leftPct =
                                        ((clampedStart - windowStartMs) /
                                            (TOTAL_DAYS * MS_PER_DAY)) *
                                        100;
                                    const widthPct = Math.max(
                                        ((clampedEnd - clampedStart) /
                                            (TOTAL_DAYS * MS_PER_DAY)) *
                                            100,
                                        100 / TOTAL_DAYS
                                    );

                                    const overdue = isTaskOverdue(
                                        task.due_date,
                                        task.status
                                    );

                                    const barColor =
                                        task.status === "done"
                                            ? "bg-emerald-500 hover:bg-emerald-600"
                                            : overdue
                                              ? "bg-rose-500 hover:bg-rose-600"
                                              : task.status === "in_progress"
                                                ? "bg-amber-500 hover:bg-amber-600"
                                                : "bg-zinc-700 hover:bg-zinc-800";

                                    return (
                                        <div
                                            key={task.id}
                                            onClick={() => onSelectTask(task)}
                                            className="flex items-stretch hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition cursor-pointer"
                                        >
                                            <div className="w-52 shrink-0 px-4 py-3 border-r border-zinc-100 dark:border-zinc-800 flex flex-col justify-center min-w-0">
                                                <p
                                                    className={`text-xs font-medium truncate ${
                                                        task.status === "done"
                                                            ? "line-through text-zinc-400 dark:text-zinc-500"
                                                            : "text-zinc-900 dark:text-zinc-100"
                                                    }`}
                                                    title={task.title}
                                                >
                                                    {task.title}
                                                </p>
                                                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                                                    {task.due_date
                                                        ? `Due ${formatDateTime(task.due_date)}`
                                                        : `Starts ${formatDateTime(task.start_date!)}`}
                                                </p>
                                            </div>

                                            <div className="flex-1 relative grid grid-cols-14 items-center">
                                                {days.map((day) => (
                                                    <div
                                                        key={day.date.toISOString()}
                                                        className={`h-full border-r border-zinc-100/80 dark:border-zinc-800/80 last:border-r-0 ${
                                                            day.isToday
                                                                ? "bg-amber-50/40 dark:bg-amber-500/10"
                                                                : day.isWeekend
                                                                  ? "bg-zinc-50/60 dark:bg-zinc-950/40"
                                                                  : ""
                                                        }`}
                                                    />
                                                ))}

                                                {isVisible && (
                                                    <div
                                                        style={{
                                                            left: `${leftPct}%`,
                                                            width: `${Math.min(widthPct, 100 - leftPct)}%`,
                                                        }}
                                                        title={`${task.title} (${task.status})`}
                                                        className={`absolute h-6 rounded-md px-2 flex items-center text-[11px] font-medium text-white shadow-xs transition ${barColor}`}
                                                    >
                                                        <span className="truncate">
                                                            {task.title}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Unscheduled tasks tray */}
            {unscheduledTasks.length > 0 && (
                <div className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-[2px] border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Unscheduled ({unscheduledTasks.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {unscheduledTasks.map((task) => (
                            <button
                                key={task.id}
                                type="button"
                                onClick={() => onSelectTask(task)}
                                className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-500/20 border border-zinc-200/80 dark:border-zinc-700 hover:border-amber-200 dark:hover:border-amber-500/40 text-xs text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
                            >
                                {task.title}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
