import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";

export default function CashFlowChartSkeleton() {
    return (
        <Panel labelledBy="cash-flow-loading-heading">
            <SectionHeader id="cash-flow-loading-heading" title="Cash flow" description="Income and expenses over time"/>

            <div role="status" aria-live="polite" className="space-y-4">
                <span className="sr-only">
                    Loading cash flow chart.
                </span>

                <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
                    <div className="flex items-center gap-5">
                        <div className="h-3 w-16 rounded-control bg-surface-hover" />

                        <div className="h-3 w-20 rounded-control bg-surface-hover" />
                    </div>

                    <div className="flex h-55 flex-col justify-between rounded-control bg-surface-hover p-4 sm:h-70 xl:h-85">
                        {Array.from(
                            { length: 5 },
                            (_, index) => (
                                <div key={index} className="border-t border-border"/>
                            )
                        )}
                    </div>

                    <div className="border-t border-border pt-3">
                        <div className="h-3 w-24 rounded-control bg-surface-hover" />
                    </div>
                </div>
            </div>
        </Panel>
    );
}
