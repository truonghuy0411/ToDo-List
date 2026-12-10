import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { useEffect, useState, type FormEvent } from "react";
import {
    Calendar,
    Check,
    Loader2,
    Plus,
    Trash2,
} from "lucide-react";
import { apiRequest } from "../api/client";
import type { Task, TaskPriority, TaskStatus } from "../types";

type FilterStatus = "all" | TaskStatus;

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

export function TaskBoard() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<FilterStatus>("all");
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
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

    async function handleDeleteTask(taskId: number) {
        setError(null);
        try {
            await apiRequest(`/tasks/${taskId}`, { method: "DELETE" });
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete task");
        }
    }

    const filteredTasks =
        filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

    const counts = {
        all: tasks.length,
        todo: tasks.filter((t) => t.status === "todo").length,
        in_progress: tasks.filter((t) => t.status === "in_progress").length,
        done: tasks.filter((t) => t.status === "done").length,
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                        Tasks
                    </h1>
                    <p className="text-sm text-zinc-500 mt-0.5">
                        {counts.done} of {counts.all} completed
                    </p>
                </div>

                <div className="inline-flex items-center p-1 bg-zinc-200/60 rounded-lg self-start">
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
            </div>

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

                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-zinc-500">Due:</span>
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="text-xs text-zinc-700 bg-zinc-100 hover:bg-zinc-200/70 rounded-md px-2 py-1 focus:outline-none cursor-pointer"
                                />
                            </div>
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
                                >                                    <p
                                    className={`text-sm font-medium leading-snug ${isDone ? "line-through text-zinc-400" : "text-zinc-900"
                                        }`}
                                >
                                        {task.title}
                                    </p>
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

                                        {task.due_date && (
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="w-3 h-3 text-zinc-400" />
                                                {new Date(task.due_date).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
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

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteTask(task.id)}
                                        aria-label="Delete task"
                                        className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 transition cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            {selectedTask && (
                <TaskDetailDrawer
                    task={selectedTask}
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
        </div>
    );
}