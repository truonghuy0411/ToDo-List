import { useState } from "react";
import { Calendar, GripVertical } from "lucide-react";
import { useI18n } from "../i18n";
import type { Task, TaskPriority, TaskStatus } from "../types";
import { formatDateTime, isTaskOverdue } from "../utils/date";

interface KanbanBoardProps {
    tasks: Task[];
    currentUserId: number;
    onSelectTask: (task: Task) => void;
    onStatusChange: (taskId: number, newStatus: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; title: string; accent: string }[] = [
    { id: "todo", title: "To do", accent: "bg-zinc-400" },
    { id: "in_progress", title: "In progress", accent: "bg-amber-500" },
    { id: "done", title: "Done", accent: "bg-emerald-500" },
];

const PRIORITY_STYLES: Record<
    TaskPriority,
    { dot: string; label: string; card: string }
> = {
    low: {
        dot: "bg-sky-500",
        label: "Low",
        card: "bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-500/25 border-l-sky-500",
    },
    medium: {
        dot: "bg-amber-500",
        label: "Medium",
        card: "bg-amber-50/80 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-500/25 border-l-amber-500",
    },
    high: {
        dot: "bg-rose-500",
        label: "High",
        card: "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-500/25 border-l-rose-500",
    },
};

export function KanbanBoard({
    tasks,
    currentUserId,
    onSelectTask,
    onStatusChange,
}: KanbanBoardProps) {
    const { t } = useI18n();
    const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
    const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

    function handleDrop(targetStatus: TaskStatus) {
        if (draggedTaskId !== null) {
            const draggedTask = tasks.find((t) => t.id === draggedTaskId);
            if (draggedTask && draggedTask.status !== targetStatus) {
                onStatusChange(draggedTaskId, targetStatus);
            }
        }
        setDraggedTaskId(null);
        setDragOverCol(null);
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            {COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.id);
                const isOver = dragOverCol === col.id;

                return (
                    <div
                        key={col.id}
                        onDragOver={(e) => {
                            e.preventDefault(); // Required to allow drop
                            if (dragOverCol !== col.id) setDragOverCol(col.id);
                        }}
                        onDragLeave={() => {
                            if (dragOverCol === col.id) setDragOverCol(null);
                        }}
                        onDrop={(e) => {
                            e.preventDefault();
                            handleDrop(col.id);
                        }}
                        className={`rounded-2xl border p-3.5 min-h-[440px] backdrop-blur-md transition ${
                            isOver
                                ? "bg-amber-50/75 dark:bg-amber-950/35 border-amber-300 dark:border-amber-500/60 ring-2 ring-amber-400/25"
                                : "bg-white/70 dark:bg-zinc-900/65 border-zinc-200/80 dark:border-zinc-800/80 shadow-xs"
                        }`}
                    >
                        {/* Column header */}
                        <div className="flex items-center justify-between px-1 mb-3">
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${col.accent}`} />
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                                    {col.id === "todo"
                                        ? t.statusTodo
                                        : col.id === "in_progress"
                                          ? t.statusInProgress
                                          : t.statusDone}
                                </h2>
                            </div>
                            <span className="text-xs font-medium text-zinc-400 dark:text-zinc-400 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-200/70 dark:border-zinc-700">
                                {colTasks.length}
                            </span>
                        </div>

                        {/* Cards */}
                        <div className="space-y-2.5">
                            {colTasks.length === 0 ? (
                                <div className="border border-dashed border-zinc-300/70 dark:border-zinc-700/70 rounded-lg py-10 text-center text-xs text-zinc-400 dark:text-zinc-500">
                                    {t.dropTaskHere}
                                </div>
                            ) : (
                                colTasks.map((task) => {
                                    const priorityMeta = PRIORITY_STYLES[task.priority];
                                    const overdue = isTaskOverdue(task.due_date, task.status);
                                    const isDragging = draggedTaskId === task.id;

                                    return (
                                        <div
                                            key={task.id}
                                            draggable
                                            onDragStart={() => setDraggedTaskId(task.id)}
                                            onDragEnd={() => {
                                                setDraggedTaskId(null);
                                                setDragOverCol(null);
                                            }}
                                            onClick={() => onSelectTask(task)}
                                            className={`group border border-l-[3.5px] rounded-xl p-3.5 shadow-xs hover:shadow-sm transition cursor-pointer ${
                                                task.status === "done"
                                                    ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-500/25 border-l-emerald-500"
                                                    : priorityMeta.card
                                            } ${
                                                isDragging ? "opacity-40 scale-[0.98]" : ""
                                            }`}
                                        >
                                            <div className="flex items-start gap-2">
                                                <GripVertical className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-zinc-400 mt-0.5 shrink-0 cursor-grab" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <p
                                                            className={`text-[15px] font-semibold leading-snug ${
                                                                task.status === "done"
                                                                    ? "line-through text-zinc-400 dark:text-zinc-500"
                                                                    : "text-zinc-950 dark:text-white"
                                                            }`}
                                                        >
                                                            {task.title}
                                                        </p>
                                                        {task.creator_id !== currentUserId && (
                                                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 shrink-0">
                                                                Shared
                                                            </span>
                                                        )}
                                                    </div>

                                                    {task.description && (
                                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                                                            {task.description}
                                                        </p>
                                                    )}

                                                    <div className="flex flex-wrap items-center gap-2.5 mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 text-[11px]">
                                                        <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                                                            <span
                                                                className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`}
                                                            />
                                                            {priorityMeta.label}
                                                        </span>

                                                        {task.due_date && (
                                                            <span
                                                                className={`inline-flex items-center gap-1 ${
                                                                    overdue
                                                                        ? "text-rose-600 font-medium"
                                                                        : "text-zinc-400"
                                                                }`}
                                                            >
                                                                <Calendar className="w-3 h-3" />
                                                                {formatDateTime(task.due_date)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
