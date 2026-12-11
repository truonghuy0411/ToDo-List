import { useEffect, useState } from "react";
import { Coffee, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { useI18n } from "../i18n";
import { playFocusChime } from "../utils/sound";

type TimerMode = "focus" | "break";

const DURATIONS: Record<TimerMode, number> = {
    focus: 25 * 60,
    break: 5 * 60,
};

function formatClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface FocusTimerProps {
    onSessionComplete?: (mode: TimerMode) => void;
}

export function FocusTimer({ onSessionComplete }: FocusTimerProps) {
    const { t } = useI18n();
    const [mode, setMode] = useState<TimerMode>("focus");
    const [secondsLeft, setSecondsLeft] = useState(DURATIONS.focus);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        if (!running) return;

        const id = window.setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    setRunning(false);
                    playFocusChime();
                    onSessionComplete?.(mode);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => window.clearInterval(id);
    }, [running, mode, onSessionComplete]);

    function switchMode(nextMode: TimerMode) {
        setRunning(false);
        setMode(nextMode);
        setSecondsLeft(DURATIONS[nextMode]);
    }

    function handleReset() {
        setRunning(false);
        setSecondsLeft(DURATIONS[mode]);
    }

    const total = DURATIONS[mode];
    const progressPct = ((total - secondsLeft) / total) * 100;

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
                        onClick={() => switchMode("focus")}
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
                        onClick={() => switchMode("break")}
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

            {/* Countdown + controls */}
            <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {formatClock(secondsLeft)}
                </span>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => {
                            if (secondsLeft === 0) setSecondsLeft(DURATIONS[mode]);
                            setRunning((r) => !r);
                        }}
                        aria-label={running ? t.pauseTimer : t.startTimer}
                        className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition cursor-pointer"
                    >
                        {running ? (
                            <Pause className="w-3.5 h-3.5" />
                        ) : (
                            <Play className="w-3.5 h-3.5" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        aria-label={t.resetTimer}
                        className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Slim progress bar */}
            <div className="h-1 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                <div
                    style={{ width: `${progressPct}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                        mode === "focus" ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                />
            </div>
        </div>
    );
}
