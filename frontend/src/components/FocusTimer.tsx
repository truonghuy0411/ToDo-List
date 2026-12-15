import { useState } from "react";
import { Coffee, Maximize2, Play, Timer } from "lucide-react";
import { useI18n } from "../i18n";

type TimerMode = "focus" | "break";

interface FocusTimerProps {
    onLaunchFocus: (mode: TimerMode) => void;
}

export function FocusTimer({ onLaunchFocus }: FocusTimerProps) {
    const { t } = useI18n();
    const [mode, setMode] = useState<TimerMode>("focus");

    return (
        <div className="p-3 rounded-xl bg-zinc-50/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {mode === "focus" ? (
                        <Timer className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                        <Coffee className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    {mode === "focus" ? t.focus : t.break}
                </span>

                <div className="inline-flex items-center p-0.5 bg-zinc-200/70 dark:bg-zinc-800 rounded-md text-[10px]">
                    <button
                        type="button"
                        onClick={() => setMode("focus")}
                        className={`px-1.5 py-0.5 rounded font-medium transition cursor-pointer ${
                            mode === "focus"
                                ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                : "text-zinc-500 dark:text-zinc-400"
                        }`}
                    >
                        25m
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("break")}
                        className={`px-1.5 py-0.5 rounded font-medium transition cursor-pointer ${
                            mode === "break"
                                ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-xs"
                                : "text-zinc-500 dark:text-zinc-400"
                        }`}
                    >
                        5m
                    </button>
                </div>
            </div>

            {/* Clock preview + Launch full-screen Focus Mode */}
            <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {mode === "focus" ? "25:00" : "05:00"}
                </span>

                <button
                    type="button"
                    onClick={() => onLaunchFocus(mode)}
                    title={t.enterFocusMode}
                    aria-label={t.enterFocusMode}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white transition cursor-pointer shadow-xs ${
                        mode === "focus"
                            ? "bg-amber-500 hover:bg-amber-600"
                            : "bg-emerald-500 hover:bg-emerald-600"
                    }`}
                >
                    <Play className="w-3 h-3 fill-current" />
                    <Maximize2 className="w-3 h-3" />
                </button>
            </div>
        </div>
    );
}
