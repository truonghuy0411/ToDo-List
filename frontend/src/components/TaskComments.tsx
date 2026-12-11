import { useEffect, useState, type FormEvent } from "react";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";
import type { Comment } from "../types";
import { formatDateTime } from "../utils/date";
import { ConfirmDialog } from "./ConfirmDialog";

interface TaskCommentsProps {
    taskId: number;
    currentUserId: number;
}

export function TaskComments({ taskId, currentUserId }: TaskCommentsProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [content, setContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function fetchComments() {
            setLoading(true);
            setError(null);
            try {
                const data = await apiRequest<{ comments: Comment[] }>(
                    `/tasks/${taskId}/comments`
                );
                if (!cancelled) {
                    setComments(data.comments);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error ? err.message : "Failed to load comments"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchComments();
        return () => {
            cancelled = true;
        };
    }, [taskId]);

    async function handlePostComment(e: FormEvent) {
        e.preventDefault();
        if (!content.trim()) return;

        setSubmitting(true);
        setError(null);

        try {
            const data = await apiRequest<{ comment: Comment }>(
                `/tasks/${taskId}/comments`,
                {
                    method: "POST",
                    body: JSON.stringify({ content: content.trim() }),
                }
            );
            setComments((prev) => [...prev, data.comment]);
            setContent("");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to post comment"
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDeleteComment(commentId: number) {
        setError(null);
        try {
            await apiRequest(`/tasks/${taskId}/comments/${commentId}`, {
                method: "DELETE",
            });
            setComments((prev) => prev.filter((c) => c.id !== commentId));
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to delete comment"
            );
        }
    }

    return (
        <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Comments ({comments.length})
                </h3>
            </div>

            {error && (
                <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="py-4 flex justify-center">
                    <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                </div>
            ) : comments.length === 0 ? (
                <p className="text-xs text-zinc-400">
                    No comments yet. Start a note or discussion below.
                </p>
            ) : (
                <div className="space-y-3">
                    {comments.map((comment) => (
                        <div
                            key={comment.id}
                            className="group flex items-start gap-2.5 text-sm"
                        >
                            <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-[11px] font-medium flex items-center justify-center shrink-0 uppercase mt-0.5">
                                {comment.username.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 rounded-lg px-3 py-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                        {comment.username}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] text-zinc-400">
                                            {formatDateTime(comment.created_at)}
                                        </span>
                                        {comment.user_id === currentUserId && (
                                            <button
                                                type="button"
                                                onClick={() => setPendingDeleteId(comment.id)}
                                                aria-label="Delete comment"
                                                className="p-0.5 text-zinc-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1 whitespace-pre-wrap break-words">
                                    {comment.content}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <form onSubmit={handlePostComment} className="flex items-center gap-2">
                <input
                    type="text"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
                />
                <button
                    type="submit"
                    disabled={submitting || !content.trim()}
                    aria-label="Post comment"
                    className="p-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white rounded-lg transition cursor-pointer shrink-0"
                >
                    {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                        <Send className="w-3.5 h-3.5" />
                    )}
                </button>
            </form>

            {pendingDeleteId !== null && (
                <ConfirmDialog
                    title="Delete comment?"
                    message="Do you want to delete this comment? This action cannot be undone."
                    onCancel={() => setPendingDeleteId(null)}
                    onConfirm={() => {
                        const targetId = pendingDeleteId;
                        setPendingDeleteId(null);
                        handleDeleteComment(targetId);
                    }}
                />
            )}
        </div>
    );
}
