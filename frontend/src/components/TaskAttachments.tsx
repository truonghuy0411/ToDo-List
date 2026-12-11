import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, Loader2, Paperclip, Trash2, Upload } from "lucide-react";
import { API_BASE_URL, apiRequest, getToken } from "../api/client";
import type { Attachment } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

interface TaskAttachmentsProps {
    taskId: number;
    currentUserId: number;
    isCreator: boolean;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function TaskAttachments({
    taskId,
    currentUserId,
    isCreator,
}: TaskAttachmentsProps) {
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] = useState<Attachment | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function fetchAttachments() {
            setLoading(true);
            setError(null);
            try {
                const data = await apiRequest<{ attachments: Attachment[] }>(
                    `/tasks/${taskId}/attachments`
                );
                if (!cancelled) {
                    setAttachments(data.attachments);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error ? err.message : "Failed to load attachments"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchAttachments();
        return () => {
            cancelled = true;
        };
    }, [taskId]);

    async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const token = getToken();
            const response = await fetch(
                `${API_BASE_URL}/tasks/${taskId}/attachments`,
                {
                    method: "POST",
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                    body: formData,
                }
            );

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Upload failed");
            }

            setAttachments((prev) => [data.attachment, ...prev]);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to upload file");
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    }

    async function handleDownload(attachment: Attachment) {
        setError(null);
        try {
            const token = getToken();
            const response = await fetch(
                `${API_BASE_URL}/tasks/${taskId}/attachments/${attachment.id}/download`,
                {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                }
            );

            if (!response.ok) {
                throw new Error("Failed to download file");
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = attachment.original_name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to download file");
        }
    }

    async function handleDelete(attachmentId: number) {
        setError(null);
        try {
            await apiRequest(`/tasks/${taskId}/attachments/${attachmentId}`, {
                method: "DELETE",
            });
            setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete file");
        }
    }

    return (
        <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Paperclip className="w-3.5 h-3.5 text-zinc-400" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Attachments ({attachments.length})
                    </h3>
                </div>

                <div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileSelect}
                        className="hidden"
                    />
                    <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 disabled:opacity-50 rounded-md transition cursor-pointer"
                    >
                        {uploading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                            <Upload className="w-3 h-3" />
                        )}
                        Upload
                    </button>
                </div>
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
            ) : attachments.length === 0 ? (
                <p className="text-xs text-zinc-400">
                    No files attached (max 10 MB per file).
                </p>
            ) : (
                <div className="space-y-2">
                    {attachments.map((file) => {
                        const canDelete = isCreator || file.uploaded_by === currentUserId;
                        return (
                            <div
                                key={file.id}
                                className="group flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800"
                            >
                                <div className="min-w-0 flex-1">
                                    <p
                                        className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate"
                                        title={file.original_name}
                                    >
                                        {file.original_name}
                                    </p>
                                    <p className="text-[11px] text-zinc-400">
                                        {formatFileSize(file.size_bytes)}
                                        {file.uploaded_by_username
                                            ? ` · ${file.uploaded_by_username}`
                                            : ""}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleDownload(file)}
                                        title="Download"
                                        aria-label={`Download ${file.original_name}`}
                                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-md transition cursor-pointer"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                    </button>
                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => setPendingDelete(file)}
                                            title="Delete"
                                            aria-label={`Delete ${file.original_name}`}
                                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {pendingDelete && (
                <ConfirmDialog
                    title="Delete file?"
                    message={`Do you want to delete "${pendingDelete.original_name}"? This action cannot be undone.`}
                    onCancel={() => setPendingDelete(null)}
                    onConfirm={() => {
                        const targetId = pendingDelete.id;
                        setPendingDelete(null);
                        handleDelete(targetId);
                    }}
                />
            )}
        </div>
    );
}
