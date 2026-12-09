import { useMemo } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { CashFlowSeries, CashFlowSeriesPoint } from "../../types/cashFlowSeries";

import { CHART_COLORS, CHART_CONFIG } from "../../config/chart";

import {
    formatCashFlowAxisLabel,
    formatCashFlowTooltipLabel,
    formatChartAxisMoney,
    formatChartDateRange,
    formatSignedChartMoney,
} from "../../lib/chartFormatters";
import { formatMoney } from "../../lib/money";

import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";
import CashFlowTooltip from "./CashFlowTooltip";

type CashFlowChartProps = {
    series: CashFlowSeries;
    asOfDate: string;
};

type ChartLegendItemProps = {
    label: string;
    indicatorClassName: string;
};

function ChartLegendItem({ label, indicatorClassName }: ChartLegendItemProps) {
    return (
        <div className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-2.5 rounded-sm ${indicatorClassName}`}/>

            <span className="text-caption text-muted">
                {label}
            </span>
        </div>
    );
}

function CashFlowEmptyState() {
    return (
        <div className="flex min-h-55 flex-col items-center justify-center gap-3 px-4 text-center">
            <div className="flex size-12 items-center justify-center rounded-panel bg-surface-hover">
                <ChartNoAxesCombined size={24} className="text-muted" aria-hidden="true"/>
            </div>

            <div>
                <p className="text-body font-medium text-foreground">
                    No cash flow activity
                </p>

                <p className="mt-1 text-caption text-muted">
                    No income or expenses recorded for this period.
                </p>
            </div>
        </div>
    );
}

export default function CashFlowChart({ series, asOfDate }: CashFlowChartProps) {
    const chartData = useMemo(() => {
        return series.points.filter((point) => point.startDate <= asOfDate).map((point) => ({
                ...point,
                endDate: point.endDate > asOfDate ? asOfDate: point.endDate,
        }));
    }, [series.points, asOfDate]);

    const pointIndex = useMemo(() => {
        return new Map<string, CashFlowSeriesPoint>(chartData.map((point) => [point.startDate, point,]));
    }, [chartData]);

    const hasCashFlowActivity = chartData.some((point) => point.incomeMinor > 0 || point.expenseMinor > 0);

    const visibleRange = chartData.length > 0 ? {
        startDate: chartData[0]!.startDate,
        endDate: chartData[chartData.length - 1]!.endDate,
    } : null;

    return (
        <Panel labelledBy="cash-flow-chart-heading">
            <SectionHeader
                id="cash-flow-chart-heading"
                title="Cash flow"
                description="Income and expenses over time"
                action={
                    visibleRange ? (
                        <span className="text-caption text-muted">
                            {formatChartDateRange(visibleRange)}
                        </span>
                    ) : undefined
                }
            />

            {!hasCashFlowActivity ? (
                <CashFlowEmptyState />
            ) : (
                <>
                    <div className="mb-4 flex flex-wrap items-center gap-5">
                        <ChartLegendItem label="Income" indicatorClassName="bg-chart-income"/>

                        <ChartLegendItem label="Expenses" indicatorClassName="bg-chart-expense"/>
                    </div>

                    <div className="h-55 min-w-0 sm:h-70 xl:h-85">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <BarChart
                                data={chartData}
                                margin={CHART_CONFIG.margin}
                                barGap={CHART_CONFIG.barGap}
                                barCategoryGap={CHART_CONFIG.barCategoryGap}
                                accessibilityLayer
                            >
                                <CartesianGrid
                                    vertical={false}
                                    stroke={CHART_COLORS.grid}
                                    strokeDasharray={CHART_CONFIG.gridDashArray}
                                />

                                <XAxis
                                    dataKey="startDate"
                                    axisLine={false}
                                    tickLine={false}
                                    tickMargin={10}
                                    minTickGap={24}
                                    tick={{fill: CHART_COLORS.axis, fontSize: CHART_CONFIG.axisFontSize}}
                                    tickFormatter={(value: string) => {
                                        const point = pointIndex.get(value);

                                        return point ? formatCashFlowAxisLabel(point, series.granularity) : value;
                                    }}
                                />

                                <YAxis
                                    width={58}
                                    axisLine={false}
                                    tickLine={false}
                                    tickMargin={8}
                                    allowDecimals={false}
                                    domain={[0, "auto"]}
                                    tick={{fill: CHART_COLORS.axis, fontSize: CHART_CONFIG.axisFontSize}}
                                    tickFormatter={(value: number) => formatChartAxisMoney(Math.round(value), series.currency)}
                                />

                                <Tooltip
                                    cursor={{fill: CHART_COLORS.cursor}}
                                    isAnimationActive={false}
                                    content={({active, label}) => {
                                        if (!active || typeof label !== "string") {
                                            return null;
                                        }

                                        const point = pointIndex.get(label);

                                        if (!point) {
                                            return null;
                                        }

                                        return (
                                            <CashFlowTooltip point={point} currency={series.currency}/>
                                        );
                                    }}
                                />

                                <Bar
                                    name="Income"
                                    dataKey="incomeMinor"
                                    fill={CHART_COLORS.income}
                                    maxBarSize={CHART_CONFIG.maxBarSize}
                                    radius={[CHART_CONFIG.barRadius, CHART_CONFIG.barRadius, 0, 0]}
                                    isAnimationActive={false}
                                />

                                <Bar
                                    name="Expenses"
                                    dataKey="expenseMinor"
                                    fill={CHART_COLORS.expense}
                                    maxBarSize={CHART_CONFIG.maxBarSize}
                                    radius={[CHART_CONFIG.barRadius, CHART_CONFIG.barRadius, 0, 0]}
                                    isAnimationActive={false}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <details className="mt-4 border-t border-border pt-3">
                        <summary className="cursor-pointer text-caption font-medium text-muted hover:text-foreground">
                            View chart data
                        </summary>

                        <div className="mt-3 max-h-80 overflow-auto">
                            <table className="w-full whitespace-nowrap text-left text-caption">
                                <caption className="sr-only">
                                    Cash flow by reporting period
                                </caption>

                                <thead className="border-b border-border text-muted">
                                    <tr>
                                        <th scope="col" className="py-2 pr-4">
                                            Period
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-right">
                                            Income
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-right">
                                            Expenses
                                        </th>
                                        <th scope="col" className="py-2 pl-3 text-right">
                                            Net cash flow
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-border">
                                    {chartData.map((point) => (
                                        <tr key={point.startDate}>
                                            <th scope="row" className="py-2 pr-4 font-normal text-muted">
                                                {formatCashFlowTooltipLabel(point)}
                                            </th>

                                            <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                                {formatMoney(point.incomeMinor, series.currency)}
                                            </td>

                                            <td className="px-3 py-2 text-right tabular-nums text-foreground">
                                                {formatMoney(point.expenseMinor, series.currency)}
                                            </td>

                                            <td className="py-2 pl-3 text-right tabular-nums text-foreground">
                                                {formatSignedChartMoney(point.netCashFlowMinor, series.currency)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </details>
                </>
            )}
        </Panel>
    );
}
