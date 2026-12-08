import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";

import type { CashFlowSummary } from "../../types/cashFlow";

type TransactionActivityProps = {
    cashFlow: CashFlowSummary;
};

export default function TransactionActivity({ cashFlow }: TransactionActivityProps) {
    const metrics = [
        {
            label: "Transactions",
            value: cashFlow.transactionCount,
        },
        {
            label: "Income",
            value: cashFlow.incomeCount,
        },
        {
            label: "Expenses",
            value: cashFlow.expenseCount,
        },
        {
            label: "Transfers",
            value: cashFlow.transferCount,
        },
    ];

    return (
        <Panel labelledBy="transaction-activity-heading">
            <SectionHeader
                id="transaction-activity-heading"
                title="Transaction activity"
                description="Activity during the selected period"
                action={
                    <Link
                        to="/activity"
                        className="
                            inline-flex items-center gap-1.5
                            rounded-control py-1
                            text-label text-primary
                            transition-colors
                            hover:text-primary-hover
                            hover:underline
                        "
                    >
                        View transactions

                        <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true"/>
                    </Link>
                }
            />

            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
                {metrics.map((metric) => (
                    <div key={metric.label} className="min-w-0">
                        <dt className="text-label text-muted">
                            {metric.label}
                        </dt>

                        <dd className="mt-2 break-words text-metric text-foreground tabular-nums">
                            {metric.value.toLocaleString("en-AU")}
                        </dd>
                    </div>
                ))}
            </dl>

            {cashFlow.transactionCount === 0 && (
                <p className="mt-5 text-caption text-muted">
                    No transactions recorded in this period.
                </p>
            )}
        </Panel>
    );
}