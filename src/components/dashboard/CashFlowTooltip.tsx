import type { CurrencyCode } from "../../types/money";
import type { CashFlowSeriesPoint } from "../../types/cashFlowSeries";

import { formatMoney } from "../../lib/money";
import { formatCashFlowTooltipLabel, formatSignedChartMoney } from "../../lib/chartFormatters";

type CashFlowTooltipProps = {
    point: CashFlowSeriesPoint;
    currency: CurrencyCode;
};

type TooltipMetricProps = {
    label: string;
    value: string;
    indicatorClassName: string;
};

function TooltipMetric({ label, value, indicatorClassName }: TooltipMetricProps) {
    return (
        <div className="flex items-center justify-between gap-5">
            <dt className="flex items-center gap-2 text-caption text-muted">
                <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${indicatorClassName}`}/>

                {label}
            </dt>

            <dd className="text-body font-medium tabular-nums text-foreground">
                {value}
            </dd>
        </div>
    );
}

function getNetCashFlowClassName(amountMinor: number): string {
    if (amountMinor > 0) {
        return "text-positive";
    }

    if (amountMinor < 0) {
        return "text-negative";
    }

    return "text-foreground";
}

export default function CashFlowTooltip({ point, currency }: CashFlowTooltipProps) {
    const netCashFlowClassName = getNetCashFlowClassName(point.netCashFlowMinor);

    return (
        <div className="min-w-52 rounded-control border border-chart-tooltip-border bg-chart-tooltip p-3 shadow-chart-tooltip">
            <p className="mb-3 text-label font-semibold text-foreground">
                {formatCashFlowTooltipLabel(point)}
            </p>

            <dl className="space-y-2">
                <TooltipMetric
                    label="Income"
                    value={formatMoney(point.incomeMinor, currency)}
                    indicatorClassName="bg-chart-income"
                />

                <TooltipMetric
                    label="Expenses"
                    value={formatMoney(point.expenseMinor, currency)}
                    indicatorClassName="bg-chart-expense"
                />

                <div className="flex items-center justify-between gap-5 border-t border-border pt-2">
                    <dt className="text-caption font-medium text-foreground">
                        Net cash flow
                    </dt>

                    <dd className={`text-body font-semibold tabular-nums ${netCashFlowClassName}`}>
                        {formatSignedChartMoney(point.netCashFlowMinor, currency)}
                    </dd>
                </div>
            </dl>
        </div>
    );
}
