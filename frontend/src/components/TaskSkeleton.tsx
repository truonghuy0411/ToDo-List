export function TaskSkeleton() {
    return (
        <div className="space-y-2.5" aria-busy="true" aria-label="Loading tasks">
            {[0, 1, 2, 3].map((idx) => (
                <div
                    key={idx}
                    className="rounded-xl border border-zinc-200/70 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/70 backdrop-blur-sm px-4 py-3.5 flex items-center gap-3.5 animate-pulse"
                >
                    <div className="w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-800 shrink-0" />
                    <div className="flex-1 space-y-2">
                        <div
                            className="h-4 rounded-md bg-zinc-200/90 dark:bg-zinc-800"
                            style={{ width: `${55 + ((idx * 17) % 30)}%` }}
                        />
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-14 rounded bg-zinc-200/70 dark:bg-zinc-800/80" />
                            <div className="h-3 w-28 rounded bg-zinc-200/70 dark:bg-zinc-800/80" />
                            <div className="h-3 w-24 rounded bg-zinc-200/70 dark:bg-zinc-800/80" />
                        </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-2 shrink-0">
                        <div className="h-7 w-20 rounded-lg bg-zinc-200/70 dark:bg-zinc-800" />
                        <div className="h-7 w-24 rounded-lg bg-zinc-200/70 dark:bg-zinc-800" />
                    </div>
                </div>
            ))}
        </div>
    );
}
