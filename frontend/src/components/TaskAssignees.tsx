import { useEffect, useState, type FormEvent } from "react";
import { Loader2, UserPlus, Users, X } from "lucide-react";
import { apiRequest } from "../api/client";
import type { Assignee } from "../types";

interface TaskAssigneesProps {
    taskId: number;
    isCreator: boolean;
}

export function TaskAssignees({ taskId, isCreator }: TaskAssigneesProps) {
    const [assignees, setAssignees] = useState<Assignee[]>([]);
    const [loading, setLoading] = useState(true);
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function fetchAssignees() {
            setLoading(true);
            setError(null);
            try {
                const data = await apiRequest<{ assignees: Assignee[] }>(
                    `/tasks/${taskId}/assignees`
                );
                if (!cancelled) {
                    setAssignees(data.assignees);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error ? err.message : "Failed to load assignees"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchAssignees();
        return () => {
            cancelled = true;
        };
    }, [taskId]);

    async function handleAssign(e: FormEvent) {
        e.preventDefault();
        if (!email.trim()) return;

        setSubmitting(true);
        setError(null);

        try {
            const data = await apiRequest<{ assignee: Assignee }>(
                `/tasks/${taskId}/assignees`,
                {
                    method: "POST",
                    body: JSON.stringify({ email: email.trim() }),
                }
            );
            setAssignees((prev) =>
                prev.some((a) => a.id === data.assignee.id)
                    ? prev
                    : [...prev, data.assignee]
            );
            setEmail("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to assign user");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleUnassign(userId: number) {
        setError(null);
        try {
            await apiRequest(`/tasks/${taskId}/assignees/${userId}`, {
                method: "DELETE",
            });
            setAssignees((prev) => prev.filter((a) => a.id !== userId));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to remove assignee");
        }
    }

    return (
        <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
            <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-zinc-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Assignees ({assignees.length})
                </h3>
            </div>

            {error && (
                <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="py-2 flex justify-center">
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                </div>
            ) : assignees.length === 0 ? (
                <p className="text-xs text-zinc-400">
                    No one else assigned yet.
                </p>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {assignees.map((assignee) => (
                        <div
                            key={assignee.id}
                            title={assignee.email}
                            className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-200"
                        >
                            <span className="w-5 h-5 rounded-full bg-zinc-800 dark:bg-amber-500 text-white text-[10px] font-medium flex items-center justify-center uppercase">
                                {assignee.username.charAt(0)}
                            </span>
                            <span className="font-medium">{assignee.username}</span>
                            {isCreator && (
                                <button
                                    type="button"
                                    onClick={() => handleUnassign(assignee.id)}
                                    aria-label={`Remove ${assignee.username}`}
                                    className="text-zinc-400 hover:text-red-600 transition cursor-pointer"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {isCreator && (
                <form onSubmit={handleAssign} className="flex items-center gap-2">
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Assign by user email..."
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !email.trim()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 disabled:opacity-40 text-white text-xs font-medium rounded-lg transition cursor-pointer shrink-0"
                    >
                        {submitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                        )}
                        Assign
                    </button>
                </form>
            )}
        </div>
    );
}
