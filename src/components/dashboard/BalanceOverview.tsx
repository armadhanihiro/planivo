import Panel from "../ui/Panel";

import { formatMoney } from "../../lib/money";
import type { FinancialOverview } from "../../types/financialOverview";

type BalanceOverviewProps = {
    overview: FinancialOverview;
};

type FinancialMetricProps = {
    label: string;
    value: string;
    description: string;
    valueClassName?: string;
    className?: string;
};

function FinancialMetric({ label, value, description, valueClassName = "text-foreground", className = "" }: FinancialMetricProps) {
    return (
        <div className={`min-w-0 ${className}`}>
            <dt className="text-label text-muted">
                {label}
            </dt>

            <dd className={`mt-2 break-words text-[clamp(1rem,5.5vw,1.5rem)] leading-tight font-semibold tracking-tight tabular-nums ${valueClassName}`}>
                {value}
            </dd>

            <dd className="mt-1 text-caption text-muted">
                {description}
            </dd>
        </div>
    );
}

export default function BalanceOverview({ overview }: BalanceOverviewProps) {
    const { currency, asOfDate, totalBalanceMinor, accounts, cashFlow } = overview;
    const formattedDate = new Intl.DateTimeFormat("en-AU", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    }).format(
        new Date(`${asOfDate}T00:00:00Z`)
    );

    const netCashFlow = formatMoney(cashFlow.netCashFlowMinor, currency);
    const formattedNetCashFlow = cashFlow.status === "positive" ? `+${netCashFlow}` : netCashFlow;
    const netCashFlowColor = cashFlow.status === "positive" ? "text-positive" : cashFlow.status === "negative" ? "text-negative" : "text-foreground";
    const cashFlowRate = cashFlow.cashFlowRate === null ? "Cash flow rate: N/A" : `${cashFlow.cashFlowRate.toFixed(2)}% of income`;
    const accountLabel = accounts.length === 1 ? "account" : "accounts";

    return (
        <Panel labelledBy="balance-overview-heading">
            {/* Current account balance */}
            <div className="flex items-center justify-between gap-3">
                <h2 id="balance-overview-heading" className="text-body font-medium text-muted">
                    Total balance
                </h2>

                <span className="text-label text-muted">
                    {currency}
                </span>
            </div>

            <p className="mt-3 break-words text-display text-foreground tabular-nums">
                {formatMoney(totalBalanceMinor, currency)}
            </p>

            <p className="mt-2 text-caption text-muted">
                Across {accounts.length} {accountLabel}
                {" · "}
                As of {formattedDate}
            </p>

            {/* Period-based financial summary */}
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 lg:grid-cols-3 lg:gap-6">
                <FinancialMetric
                    label="Income"
                    value={formatMoney(cashFlow.incomeMinor, currency)}
                    description={`${cashFlow.incomeCount} ${cashFlow.incomeCount === 1 ? "transaction" : "transactions"}`}
                />

                <FinancialMetric
                    label="Expenses"
                    value={formatMoney(cashFlow.expenseMinor, currency)}
                    description={`${cashFlow.expenseCount} ${cashFlow.expenseCount === 1 ? "transaction" : "transactions"}`}
                    className="border-l border-border pl-4 lg:pl-6"
                />

                <FinancialMetric
                    label="Net cash flow"
                    value={formattedNetCashFlow}
                    description={cashFlowRate}
                    valueClassName={netCashFlowColor}
                    className="col-span-2 border-t border-border pt-4 lg:col-span-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
                />
            </dl>
        </Panel>
    );
}