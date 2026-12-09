
import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";

export default function SpendingCategoryChartSkeleton() {
    return (
        <Panel labelledBy="spending-category-loading-heading">
            <SectionHeader
                id="spending-category-loading-heading"
                title="Spending by category"
                description="Understand where your money goes"
            />

            <div role="status" aria-live="polite">
                <span className="sr-only">
                    Loading spending category chart.
                </span>

                <div aria-hidden="true" className="motion-safe:animate-pulse">
                    {/* Donut placeholder */}
                    <div className="flex h-55 items-center justify-center sm:h-65 xl:h-70">
                        <div className="flex size-44 items-center justify-center rounded-full border-[24px] border-surface-hover sm:size-48">
                            <div className="space-y-2">
                                <div className="mx-auto h-3 w-20 rounded bg-surface-hover" />

                                <div className="mx-auto h-6 w-24 rounded bg-surface-hover" />

                                <div className="mx-auto h-3 w-16 rounded bg-surface-hover" />
                            </div>
                        </div>
                    </div>

                    {/* Category rows */}
                    <div className="mt-4 space-y-1">
                        {Array.from(
                            { length: 7 },
                            (_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3 px-2 py-3"
                                >
                                    <div className="size-2.5 shrink-0 rounded-sm bg-surface-hover" />

                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="h-3 w-24 max-w-full rounded bg-surface-hover" />

                                        <div className="h-1 w-full rounded-full bg-surface-hover" />
                                    </div>

                                    <div className="h-3 w-9 rounded bg-surface-hover" />

                                    <div className="h-4 w-16 rounded bg-surface-hover" />
                                </div>
                            ),
                        )}
                    </div>

                    {/* Data disclosure placeholder */}
                    <div className="mt-5 border-t border-border pt-4">
                        <div className="h-4 w-28 rounded bg-surface-hover" />
                    </div>
                </div>
            </div>
        </Panel>
    );
}
