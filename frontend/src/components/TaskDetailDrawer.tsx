import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { apiRequest } from "../api/client";
import type { Task, TaskPriority, TaskStatus } from "../types";

interface TaskDetailDrawerProps {
    task: Task;
    onClose: () => void;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
}

function toDateInputValue(isoString: string | null): string {
    if (!isoString) return "";
    const d = new Date(isoString);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function TaskDetailDrawer({
    task,
    onClose,
    onUpdated,
    onDeleted,
}: TaskDetailDrawerProps) {
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description ?? "");
    const [status, setStatus] = useState<TaskStatus>(task.status);
    const [priority, setPriority] = useState<TaskPriority>(task.priority);
    const [startDate, setStartDate] = useState(toDateInputValue(task.start_date));
    const [dueDate, setDueDate] = useState(toDateInputValue(task.due_date));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setTitle(task.title);
        setDescription(task.description ?? "");
        setStatus(task.status);
        setPriority(task.priority);
        setStartDate(toDateInputValue(task.start_date));
        setDueDate(toDateInputValue(task.due_date));
        setError(null);
    }, [task]);

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    async function handleSave(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) {
            setError("Title cannot be empty");
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const data = await apiRequest<{ task: Task }>(`/tasks/${task.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    title: title.trim(),
                    description: description.trim() || null,
                    status,
                    priority,
                    start_date: startDate ? new Date(startDate).toISOString() : null,
                    due_date: dueDate ? new Date(dueDate).toISOString() : null,
                }),
            });
            onUpdated(data.task);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save changes");
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        setError(null);
        try {
            await apiRequest(`/tasks/${task.id}`, { method: "DELETE" });
            onDeleted(task.id);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete task");
        }
    }

    return (
        <div className="fixed inset-0 z-30 flex justify-end">
            <div
                onClick={onClose}
                className="fixed inset-0 bg-zinc-900/20 backdrop-blur-[1px]"
            />

            <div className="relative z-10 w-full max-w-md bg-white border-l border-zinc-200 h-full flex flex-col shadow-xl">
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                        Task Details
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close details"
                        className="p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
                    {error && (
                        <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                            Title
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-3 py-2 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                            Description
                        </label>
                        <textarea
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add more context or notes..."
                            className="w-full px-3 py-2 text-sm text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            >
                                <option value="todo">To do</option>
                                <option value="in_progress">In progress</option>
                                <option value="done">Done</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                                Priority
                            </label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                                Start date
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                                Due date
                            </label>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 text-xs text-zinc-400 space-y-1">
                        <p>Created: {new Date(task.created_at).toLocaleString()}</p>
                        {task.finished_at && (
                            <p>Completed: {new Date(task.finished_at).toLocaleString()}</p>
                        )}
                    </div>

                    <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                        </button>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition cursor-pointer"
                            >
                                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Save changes
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}