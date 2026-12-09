
import { useMemo, useState } from "react";
import { ChartPie, ChevronDown } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";
import SpendingChartTooltip from "./SpendingChartTooltip";

import { SPENDING_CHART_COLORS, SPENDING_CHART_CONFIG } from "../../config/chart";

import { createSpendingChartData } from "../../lib/spendingChart";
import { formatChartDateRange } from "../../lib/chartFormatters";
import { formatMoney } from "../../lib/money";

import type { DateRange } from "../../types/date";
import type { ExpenseAnalyticsSummary } from "../../types/expenseAnalytics";

type SpendingCategoryChartProps = {
    analytics: ExpenseAnalyticsSummary;
    range: DateRange | null;
};

export default function SpendingCategoryChart({ analytics, range }: SpendingCategoryChartProps) {
    const chartData = useMemo(() => createSpendingChartData(analytics), [analytics]);
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
    const { currency, totalExpenseMinor, expenseCount, items, categories } = chartData;
    const hasExpenses = totalExpenseMinor > 0;
    const selectedItem = items.find((item) => item.id === selectedItemId);
    const displayAmount = selectedItem?.amountMinor ?? totalExpenseMinor;
    const displayLabel = selectedItem?.name ?? "Total expenses";

    function toggleSelection(itemId: string) {
        setSelectedItemId((current) => current === itemId ? null : itemId);
    }

    return (
        <Panel labelledBy="spending-category-heading">
            <SectionHeader
                id="spending-category-heading"
                title="Spending by category"
                description="Understand where your money goes"
                action={
                    <span className="text-caption text-muted">
                        {formatChartDateRange(range)}
                    </span>
                }
            />

            {hasExpenses ? (
                <>
                    {/* Donut chart */}
                    <div className="relative isolate min-w-0">
                        <div className="h-55 w-full sm:h-65 xl:h-70">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                <PieChart accessibilityLayer margin={SPENDING_CHART_CONFIG.margin}>
                                    <Pie
                                        data={items}
                                        dataKey="amountMinor"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={SPENDING_CHART_CONFIG.innerRadius}
                                        outerRadius={SPENDING_CHART_CONFIG.outerRadius}
                                        startAngle={SPENDING_CHART_CONFIG.startAngle}
                                        endAngle={SPENDING_CHART_CONFIG.endAngle}
                                        paddingAngle={0}
                                        stroke={SPENDING_CHART_COLORS.surface}
                                        strokeWidth={0}
                                        isAnimationActive={false}
                                    >
                                        {items.map((item) => (
                                            <Cell
                                                key={item.id}
                                                fill={item.color}
                                                opacity={!selectedItem || selectedItem.id === item.id ? 1 : 0.3}
                                            />
                                        ))}
                                    </Pie>

                                    <Tooltip
                                        wrapperStyle={{zIndex: 20, pointerEvents: "none"}}
                                        isAnimationActive={false}
                                        content={({ active, payload }) => {
                                            const entryId = payload?.[0]?.payload?.id;
                                            const item = items.find((entry) => entry.id === entryId);

                                            return (
                                                <SpendingChartTooltip active={active} item={item} currency={currency}/>
                                            );
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Donut center label */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center px-4 text-center"
                        >
                            <p className="max-w-32 truncate text-caption text-muted">
                                {displayLabel}
                            </p>

                            <p className="mt-1 max-w-36 truncate text-lg font-semibold tracking-tight text-foreground tabular-nums sm:max-w-40 sm:text-metric">
                                {formatMoney(displayAmount, currency)}
                            </p>

                            <p className="mt-1 text-caption text-muted">
                                {selectedItem
                                    ? `${selectedItem.percentage.toFixed(1)}% of expenses`
                                    : `${expenseCount.toLocaleString("en-AU")} transactions`}
                            </p>
                        </div>
                    </div>

                    {/* Category legend */}
                    <ul className="mt-4 space-y-1">
                        {items.map((item) => {
                            const isSelected = selectedItem?.id === item.id;

                            return (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => toggleSelection(item.id)}
                                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-control px-2 py-3 text-left transition-colors ${
                                            isSelected ? "bg-primary-soft" : "hover:bg-surface-hover"
                                        }`}
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <span
                                                aria-hidden="true"
                                                className="size-2.5 shrink-0 rounded-sm"
                                                style={{backgroundColor: item.color}}
                                            />

                                            <div className="min-w-0 flex-1">
                                                <p className="break-words text-body font-medium text-foreground">
                                                    {item.name}
                                                </p>

                                                {item.kind === "other" && (
                                                    <p className="text-caption text-muted">
                                                        {item.categories.length}{" "}
                                                        {item.categories.length === 1 ? "category" : "categories"}
                                                    </p>
                                                )}

                                                {item.kind === "category" &&
                                                    item.category.isArchived && (
                                                        <p className="text-caption text-muted">
                                                            Archived
                                                        </p>
                                                    )}

                                                <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-surface-hover">
                                                    <div
                                                        className="h-full rounded-full"
                                                        style={{
                                                            width: `${item.percentage}%`,
                                                            backgroundColor: item.color,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <span className="text-caption text-muted tabular-nums">
                                            {item.percentage.toFixed(1)}%
                                        </span>

                                        <span className="min-w-20 text-right text-body font-medium text-foreground tabular-nums">
                                            {formatMoney(item.amountMinor, currency)}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>

                    {/* Accessible selection summary */}
                    <p role="status" aria-live="polite" className="sr-only">
                        {selectedItem
                            ? `${selectedItem.name}: ${formatMoney(selectedItem.amountMinor, currency,)}, ${selectedItem.percentage.toFixed(1)} percent of expenses.`
                            : `Total expenses: ${formatMoney(totalExpenseMinor, currency)}.`}
                    </p>

                    {/* Full category data */}
                    <details className="group mt-5 border-t border-border pt-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-control text-body font-medium text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
                            View chart data

                            <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180"/>
                        </summary>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                                <caption className="sr-only">
                                    Complete spending by category
                                </caption>

                                <thead>
                                    <tr className="border-b border-border text-label text-muted">
                                        <th scope="col" className="py-2 pr-3 font-medium">
                                            Category
                                        </th>

                                        <th scope="col" className="px-2 py-2 text-right font-medium">
                                            Amount
                                        </th>

                                        <th scope="col" className="py-2 pl-2 text-right font-medium">
                                            Share
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-border">
                                    {categories.map((category) => (
                                        <tr key={category.categoryId}>
                                            <th scope="row" className="py-3 pr-3 text-body font-normal">
                                                {category.categoryName}

                                                {category.isArchived && (
                                                    <span className="block text-caption text-muted">
                                                        Archived
                                                    </span>
                                                )}
                                            </th>

                                            <td className="whitespace-nowrap px-2 py-3 text-right text-body tabular-nums">
                                                {formatMoney(category.amountMinor, currency)}
                                            </td>

                                            <td className="py-3 pl-2 text-right text-caption text-muted tabular-nums">
                                                {category.percentage.toFixed(1)}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                                <tfoot>
                                    <tr className="border-t border-border">
                                        <th scope="row" className="py-3 pr-3 text-body font-semibold">
                                            Total
                                        </th>

                                        <td className="whitespace-nowrap px-2 py-3 text-right text-body font-semibold tabular-nums">
                                            {formatMoney(totalExpenseMinor, currency)}
                                        </td>

                                        <td className="py-3 pl-2 text-right text-body font-semibold tabular-nums">
                                            100%
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </details>
                </>
            ) : (
                /* Empty state */
                <div className="flex min-h-55 flex-col items-center justify-center gap-3 py-6 text-center">
                    <div className="flex size-11 items-center justify-center rounded-panel bg-surface-hover text-muted">
                        <ChartPie size={21} strokeWidth={1.75} aria-hidden="true"/>
                    </div>

                    <div>
                        <p className="text-body font-medium">
                            No expenses in this period
                        </p>

                        <p className="mt-1 text-caption text-muted">
                            Your spending categories will appear
                            when you record expenses.
                        </p>
                    </div>
                </div>
            )}
        </Panel>
    );
}
