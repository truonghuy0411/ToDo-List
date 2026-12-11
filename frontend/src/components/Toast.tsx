import { CheckCircle2, RotateCcw, X } from "lucide-react";

export interface ToastMessage {
    id: number;
    text: string;
    onUndo?: () => void;
}

interface ToastProps {
    toast: ToastMessage;
    onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 animate-toast-in"
        >
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-lg border border-zinc-800 dark:border-zinc-200 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
                <span>{toast.text}</span>
                {toast.onUndo && (
                    <button
                        type="button"
                        onClick={() => {
                            toast.onUndo?.();
                            onDismiss();
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 dark:bg-zinc-900/10 hover:bg-white/25 dark:hover:bg-zinc-900/20 text-amber-300 dark:text-amber-700 font-semibold transition cursor-pointer"
                    >
                        <RotateCcw className="w-3 h-3" />
                        Undo
                    </button>
                )}
                <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss notification"
                    className="p-0.5 text-zinc-400 hover:text-white dark:hover:text-zinc-900 transition cursor-pointer"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
}
