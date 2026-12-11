import { useEffect, useState, type ReactNode } from "react";
import {
    Bold,
    Check,
    Code,
    Eye,
    FileText,
    Heading2,
    ListChecks,
    Loader2,
    Pencil,
    Save,
} from "lucide-react";
import { apiRequest } from "../api/client";
import type { TaskDocumentData } from "../types";
import { formatDateTime } from "../utils/date";

interface TaskDocumentProps {
    taskId: number;
}

// Render inline Markdown (**bold**, *italic*, `code`) safely as React nodes (no dangerouslySetInnerHTML -> XSS-safe)
function renderInline(text: string): ReactNode[] {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return tokens.map((token, idx) => {
        if (token.startsWith("**") && token.endsWith("**")) {
            return (
                <strong key={idx} className="font-semibold text-zinc-900">
                    {token.slice(2, -2)}
                </strong>
            );
        }
        if (token.startsWith("`") && token.endsWith("`")) {
            return (
                <code
                    key={idx}
                    className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-800 font-mono text-[11px]"
                >
                    {token.slice(1, -1)}
                </code>
            );
        }
        if (token.startsWith("*") && token.endsWith("*")) {
            return (
                <em key={idx} className="italic">
                    {token.slice(1, -1)}
                </em>
            );
        }
        return <span key={idx}>{token}</span>;
    });
}

// Lightweight, XSS-safe Markdown preview renderer
function MarkdownPreview({ content }: { content: string }) {
    if (!content.trim()) {
        return (
            <div className="py-12 text-center text-xs text-zinc-400">
                Nothing written yet. Switch to Write to start your document.
            </div>
        );
    }

    const lines = content.split("\n");
    const elements: ReactNode[] = [];
    let inCodeBlock = false;
    let codeLines: string[] = [];

    lines.forEach((line, index) => {
        if (line.trim().startsWith("```")) {
            if (inCodeBlock) {
                elements.push(
                    <pre
                        key={`code-${index}`}
                        className="p-3 rounded-lg bg-zinc-900 text-zinc-100 text-xs font-mono overflow-x-auto my-2"
                    >
                        <code>{codeLines.join("\n")}</code>
                    </pre>
                );
                codeLines = [];
                inCodeBlock = false;
            } else {
                inCodeBlock = true;
            }
            return;
        }

        if (inCodeBlock) {
            codeLines.push(line);
            return;
        }

        if (line.startsWith("### ")) {
            elements.push(
                <h3 key={index} className="text-sm font-semibold text-zinc-900 mt-4 mb-1">
                    {renderInline(line.slice(4))}
                </h3>
            );
        } else if (line.startsWith("## ")) {
            elements.push(
                <h2 key={index} className="text-base font-semibold text-zinc-900 mt-4 mb-1.5">
                    {renderInline(line.slice(3))}
                </h2>
            );
        } else if (line.startsWith("# ")) {
            elements.push(
                <h1 key={index} className="text-lg font-bold text-zinc-900 mt-4 mb-2">
                    {renderInline(line.slice(2))}
                </h1>
            );
        } else if (line.startsWith("- [x] ") || line.startsWith("- [X] ")) {
            elements.push(
                <div key={index} className="flex items-start gap-2 text-xs text-zinc-400 line-through my-1">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded bg-zinc-900 text-white inline-flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                    </span>
                    <span>{renderInline(line.slice(6))}</span>
                </div>
            );
        } else if (line.startsWith("- [ ] ")) {
            elements.push(
                <div key={index} className="flex items-start gap-2 text-xs text-zinc-700 my-1">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded border border-zinc-300 inline-block shrink-0" />
                    <span>{renderInline(line.slice(6))}</span>
                </div>
            );
        } else if (line.startsWith("- ") || line.startsWith("* ")) {
            elements.push(
                <li key={index} className="text-xs text-zinc-700 ml-4 list-disc my-0.5">
                    {renderInline(line.slice(2))}
                </li>
            );
        } else if (!line.trim()) {
            elements.push(<div key={index} className="h-2" />);
        } else {
            elements.push(
                <p key={index} className="text-xs text-zinc-700 leading-relaxed my-1">
                    {renderInline(line)}
                </p>
            );
        }
    });

    return <div className="space-y-0.5">{elements}</div>;
}

export function TaskDocument({ taskId }: TaskDocumentProps) {
    const [content, setContent] = useState("");
    const [savedContent, setSavedContent] = useState("");
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);
    const [updatedBy, setUpdatedBy] = useState<string | null>(null);
    const [mode, setMode] = useState<"write" | "preview">("write");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [justSaved, setJustSaved] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function fetchDocument() {
            setLoading(true);
            setError(null);
            try {
                const data = await apiRequest<{ document: TaskDocumentData }>(
                    `/tasks/${taskId}/document`
                );
                if (!cancelled) {
                    setContent(data.document.content);
                    setSavedContent(data.document.content);
                    setUpdatedAt(data.document.updated_at);
                    setUpdatedBy(data.document.updated_by_username);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error ? err.message : "Failed to load document"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchDocument();
        return () => {
            cancelled = true;
        };
    }, [taskId]);

    async function handleSave() {
        setSaving(true);
        setError(null);
        setJustSaved(false);
        try {
            const data = await apiRequest<{ document: TaskDocumentData }>(
                `/tasks/${taskId}/document`,
                {
                    method: "PUT",
                    body: JSON.stringify({ content }),
                }
            );
            setSavedContent(data.document.content);
            setUpdatedAt(data.document.updated_at);
            setUpdatedBy(data.document.updated_by_username);
            setJustSaved(true);
            setTimeout(() => setJustSaved(false), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save document");
        } finally {
            setSaving(false);
        }
    }

    function insertSnippet(snippet: string) {
        setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
        setMode("write");
    }

    const hasUnsavedChanges = content !== savedContent;

    if (loading) {
        return (
            <div className="py-16 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full space-y-4">
            {/* Toolbar: Write/Preview toggle + Markdown helpers */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="inline-flex items-center p-0.5 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
                    <button
                        type="button"
                        onClick={() => setMode("write")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                            mode === "write"
                                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                        }`}
                    >
                        <Pencil className="w-3 h-3" />
                        Write
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("preview")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                            mode === "preview"
                                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                        }`}
                    >
                        <Eye className="w-3 h-3" />
                        Preview
                    </button>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        title="Insert Heading"
                        onClick={() => insertSnippet("## Section Title")}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer"
                    >
                        <Heading2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        title="Insert Bold"
                        onClick={() => insertSnippet("**important note**")}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer"
                    >
                        <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        title="Insert Checklist"
                        onClick={() => insertSnippet("- [ ] Subtask item")}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer"
                    >
                        <ListChecks className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        title="Insert Code Block"
                        onClick={() => insertSnippet("```\ncode here\n```")}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition cursor-pointer"
                    >
                        <Code className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {error && (
                <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {error}
                </div>
            )}

            {/* Editor or Preview area */}
            {mode === "write" ? (
                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="# Project spec&#10;&#10;Write Markdown notes, meeting minutes, or checklists here..."
                    rows={14}
                    className="w-full flex-1 px-3.5 py-3 text-xs font-mono leading-relaxed text-zinc-800 dark:text-zinc-200 bg-zinc-50/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:bg-white dark:focus:bg-zinc-900 transition resize-y"
                />
            ) : (
                <div className="min-h-[260px] p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                    <MarkdownPreview content={content} />
                </div>
            )}

            {/* Footer: metadata + Save button */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    {updatedAt ? (
                        <span>
                            Saved {formatDateTime(updatedAt)}
                            {updatedBy ? ` by ${updatedBy}` : ""}
                        </span>
                    ) : (
                        <span>Not saved yet</span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || !hasUnsavedChanges}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-medium rounded-lg transition cursor-pointer"
                >
                    {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : justSaved ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                        <Save className="w-3.5 h-3.5" />
                    )}
                    {justSaved ? "Saved" : "Save document"}
                </button>
            </div>
        </div>
    );
}
