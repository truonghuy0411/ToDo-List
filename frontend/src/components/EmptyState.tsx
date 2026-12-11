import { Plus } from "lucide-react";
import { useI18n } from "../i18n";
import { GoldieMascot } from "./GoldieMascot";
import type { SmartView } from "./Sidebar";

interface EmptyStateProps {
    activeView: SmartView;
    hasSearchOrFilter: boolean;
    onCreateTask: () => void;
    onClearFilters: () => void;
}

export function EmptyState({
    activeView,
    hasSearchOrFilter,
    onCreateTask,
    onClearFilters,
}: EmptyStateProps) {
    const { t } = useI18n();

    const viewCopy: Record<SmartView, { title: string; subtitle: string }> = {
        all: { title: t.emptyAllTitle, subtitle: t.emptyAllSub },
        today: { title: t.emptyTodayTitle, subtitle: t.emptyTodaySub },
        upcoming: { title: t.emptyUpcomingTitle, subtitle: t.emptyUpcomingSub },
        overdue: { title: t.emptyOverdueTitle, subtitle: t.emptyOverdueSub },
        completed: { title: t.emptyCompletedTitle, subtitle: t.emptyCompletedSub },
    };

    const copy = hasSearchOrFilter
        ? { title: t.emptySearchTitle, subtitle: t.emptySearchSub }
        : viewCopy[activeView];

    return (
        <div className="py-14 px-6 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700/80 bg-white/70 dark:bg-zinc-900/60 backdrop-blur-md flex flex-col items-center text-center">
            <div className="mb-2">
                <GoldieMascot mood="happy" size="md" />
            </div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {copy.title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs leading-relaxed">
                {copy.subtitle}
            </p>
            <div className="mt-4">
                {hasSearchOrFilter ? (
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition cursor-pointer"
                    >
                        {t.clearFilters}
                    </button>
                ) : (
                    activeView !== "completed" &&
                    activeView !== "overdue" && (
                        <button
                            type="button"
                            onClick={onCreateTask}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            {t.addATask}
                        </button>
                    )
                )}
            </div>
        </div>
    );
}
