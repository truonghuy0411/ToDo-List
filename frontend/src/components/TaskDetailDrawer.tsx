import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { apiRequest } from "../api/client";
import type { Task, TaskPriority, TaskStatus } from "../types";
import {
    DUE_PRESETS,
    getPresetDueDate,
    toDateTimeLocalValue,
} from "../utils/date";
import { ConfirmDialog } from "./ConfirmDialog";
import { TaskAssignees } from "./TaskAssignees";
import { TaskAttachments } from "./TaskAttachments";
import { TaskComments } from "./TaskComments";
import { TaskDocument } from "./TaskDocument";

interface TaskDetailDrawerProps {
    task: Task;
    currentUserId: number;
    onClose: () => void;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
}

export function TaskDetailDrawer({
    task,
    currentUserId,
    onClose,
    onUpdated,
    onDeleted,
}: TaskDetailDrawerProps) {
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description ?? "");
    const [status, setStatus] = useState<TaskStatus>(task.status);
    const [priority, setPriority] = useState<TaskPriority>(task.priority);
    const [startDate, setStartDate] = useState(toDateTimeLocalValue(task.start_date));
    const [dueDate, setDueDate] = useState(toDateTimeLocalValue(task.due_date));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"details" | "document">("details");
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

    useEffect(() => {
        setTitle(task.title);
        setDescription(task.description ?? "");
        setStatus(task.status);
        setPriority(task.priority);
        setStartDate(toDateTimeLocalValue(task.start_date));
        setDueDate(toDateTimeLocalValue(task.due_date));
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
        <div className="fixed inset-0 z-40 flex justify-end">
            <div
                onClick={onClose}
                className="fixed inset-0 bg-zinc-950/25 backdrop-blur-[2px] animate-fade-in"
            />

            <div className="relative z-10 w-full max-w-lg bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-l border-zinc-200/90 dark:border-zinc-800 h-full flex flex-col shadow-2xl animate-slide-in-right">
                <div className="px-6 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center p-0.5 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
                        <button
                            type="button"
                            onClick={() => setActiveTab("details")}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                                activeTab === "details"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                            }`}
                        >
                            Details
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("document")}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                                activeTab === "document"
                                    ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                            }`}
                        >
                            Document
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close details"
                        className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {activeTab === "document" ? (
                        <TaskDocument taskId={task.id} />
                    ) : (
                        <>
                    <form onSubmit={handleSave} className="space-y-5">
                    {error && (
                        <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                            Title
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-3 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                            Description
                        </label>
                        <textarea
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add more context or notes..."
                            className="w-full px-3 py-2 text-sm text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            >
                                <option value="todo">To do</option>
                                <option value="in_progress">In progress</option>
                                <option value="done">Done</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                                Priority
                            </label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                                    Start date & time
                                </label>
                                {startDate && (
                                    <button
                                        type="button"
                                        onClick={() => setStartDate("")}
                                        className="text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <input
                                type="datetime-local"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                                    Due date & time
                                </label>
                                {dueDate ? (
                                    <button
                                        type="button"
                                        onClick={() => setDueDate("")}
                                        className="text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                                    >
                                        No deadline
                                    </button>
                                ) : (
                                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">No deadline</span>
                                )}
                            </div>
                            <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full px-3 py-2 text-sm text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
                            />
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                {DUE_PRESETS.map((preset) => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() => setDueDate(getPresetDueDate(preset.hours))}
                                        className="px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-50 dark:hover:bg-amber-500/20 hover:text-amber-700 dark:hover:text-amber-300 border border-transparent hover:border-amber-200 dark:hover:border-amber-500/40 rounded-md transition cursor-pointer"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-300 space-y-1.5">
                        <p>
                            <span className="text-zinc-400 dark:text-zinc-500">Created:</span>{" "}
                            {new Date(task.created_at).toLocaleString()}
                        </p>
                        {task.finished_at && (
                            <p>
                                <span className="text-emerald-600 dark:text-emerald-400">Completed:</span>{" "}
                                {new Date(task.finished_at).toLocaleString()}
                            </p>
                        )}
                    </div>

                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                        {task.creator_id === currentUserId ? (
                            <button
                                type="button"
                                onClick={() => setConfirmDeleteOpen(true)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 rounded-lg transition cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                            </button>
                        ) : (
                            <span className="text-[11px] text-zinc-400">
                                Assigned to you
                            </span>
                        )}

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition cursor-pointer"
                            >
                                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Save changes
                            </button>
                        </div>
                    </div>
                    </form>

                    <TaskAssignees
                        taskId={task.id}
                        isCreator={task.creator_id === currentUserId}
                    />

                    <TaskAttachments
                        taskId={task.id}
                        currentUserId={currentUserId}
                        isCreator={task.creator_id === currentUserId}
                    />

                    <TaskComments taskId={task.id} currentUserId={currentUserId} />
                        </>
                    )}
                </div>
            </div>

            {confirmDeleteOpen && (
                <ConfirmDialog
                    title="Delete task?"
                    message={`Do you want to delete "${task.title}"? All its comments, document, and attachments will also be permanently removed.`}
                    onCancel={() => setConfirmDeleteOpen(false)}
                    onConfirm={() => {
                        setConfirmDeleteOpen(false);
                        handleDelete();
                    }}
                />
            )}
        </div>
    );
}