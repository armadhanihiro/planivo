import { ChartPie } from "lucide-react";

import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";

import { formatMoney } from "../../lib/money";

import type { ExpenseClassification } from "../../types/category";
import type { ExpenseAnalyticsSummary } from "../../types/expenseAnalytics";

type SpendingBreakdownProps = {
    analytics: ExpenseAnalyticsSummary;
};

const CLASSIFICATION_LABELS: Record<ExpenseClassification, string> = {
    needs: "Needs",
    wants: "Wants",
    obligations: "Obligations",
    unclassified: "Unclassified",
};

const CLASSIFICATION_COLORS: Record<ExpenseClassification, string> = {
    needs: "bg-needs",
    wants: "bg-wants",
    obligations: "bg-obligations",
    unclassified: "bg-unclassified",
};

export default function SpendingBreakdown({ analytics }: SpendingBreakdownProps) {
    const { currency, totalExpenseMinor, classificationBreakdown } = analytics;
    const hasExpenses = totalExpenseMinor > 0;

    return (
        <Panel labelledBy="spending-breakdown-heading">
            <SectionHeader id="spending-breakdown-heading" title="Spending breakdown" description="How your expenses are allocated"/>

            {/* Total expenses */}
            <div className="mb-5">
                <p className="text-label text-muted">
                    Total expenses
                </p>

                <p className="mt-2 break-words text-metric text-foreground tabular-nums">
                    {formatMoney(totalExpenseMinor, currency)}
                </p>
            </div>

            {hasExpenses ? (
                <>
                    {/* Spending distribution bar */}
                    <div aria-hidden="true" className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                        {classificationBreakdown.filter((item) => item.amountMinor > 0).map((item) => (
                            <div
                                key={item.classification}
                                className={`h-full ${CLASSIFICATION_COLORS[item.classification]}`}
                                style={{width: `${item.percentage}%`}}
                            />
                        ))}
                    </div>

                    {/* Classification details */}
                    <ul className="mt-5 divide-y divide-border">
                        {classificationBreakdown.map((item) => (
                            <li key={item.classification} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                        aria-hidden="true"
                                        className={`size-2.5 shrink-0 rounded-sm ${CLASSIFICATION_COLORS[item.classification]}`}
                                    />

                                    <span className="break-words text-body text-foreground">
                                        {CLASSIFICATION_LABELS[item.classification]}
                                    </span>
                                </div>

                                <span className="text-caption text-muted tabular-nums">
                                    {item.percentage.toFixed(1)}%
                                </span>

                                <span className="min-w-20 text-right text-body font-medium text-foreground tabular-nums">
                                    {formatMoney(item.amountMinor, currency)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                /* Empty state */
                <div className="flex min-h-40 flex-col items-center justify-center gap-3 py-6 text-center">
                    <div className="flex size-11 items-center justify-center rounded-panel bg-surface-hover text-muted">
                        <ChartPie size={21} strokeWidth={1.75} aria-hidden="true"/>
                    </div>

                    <div>
                        <p className="text-body font-medium">
                            No expenses in this period
                        </p>

                        <p className="mt-1 text-caption text-muted">
                            Your spending breakdown will appear
                            when you record expenses.
                        </p>
                    </div>
                </div>
            )}
        </Panel>
    );
}