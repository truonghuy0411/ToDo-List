import { Plus } from "lucide-react";
import { GoldieMascot } from "./GoldieMascot";
import type { SmartView } from "./Sidebar";

interface EmptyStateProps {
    activeView: SmartView;
    hasSearchOrFilter: boolean;
    onCreateTask: () => void;
    onClearFilters: () => void;
}

const VIEW_COPY: Record<SmartView, { title: string; subtitle: string }> = {
    all: {
        title: "Your pond is crystal clear!",
        subtitle: "Add your first task and Goldie will keep you right on track.",
    },
    today: {
        title: "Nothing due today!",
        subtitle: "Enjoy the calm water, or plan something ahead for later.",
    },
    upcoming: {
        title: "No upcoming deadlines",
        subtitle: "Tasks with a future due date will swim into this view.",
    },
    overdue: {
        title: "Zero overdue tasks!",
        subtitle: "Goldie is thrilled — you're completely caught up.",
    },
    completed: {
        title: "No completed tasks yet",
        subtitle: "Check off a task to watch Goldie celebrate with bubbles!",
    },
};

export function EmptyState({
    activeView,
    hasSearchOrFilter,
    onCreateTask,
    onClearFilters,
}: EmptyStateProps) {
    const copy = hasSearchOrFilter
        ? {
              title: "No matching tasks found",
              subtitle: "Try adjusting your search keywords or status filter.",
          }
        : VIEW_COPY[activeView];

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
                        Clear filters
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
                            Add a task
                        </button>
                    )
                )}
            </div>
        </div>
    );
}
