
import { formatMoney } from "../../lib/money";

import type { CurrencyCode } from "../../types/money";
import type { SpendingChartItem } from "../../types/spendingChart";

type SpendingChartTooltipProps = {
    item?: SpendingChartItem;
    currency: CurrencyCode;
    active?: boolean;
};

const MAX_TOOLTIP_CATEGORIES = 5;

export default function SpendingChartTooltip({ item, currency, active = false }: SpendingChartTooltipProps) {
    if (!active || !item) {
        return null;
    }

    const visibleCategories = item.kind === "other" ? item.categories.slice(0, MAX_TOOLTIP_CATEGORIES) : [];
    const remainingCategoryCount = item.kind === "other" ? item.categories.length - visibleCategories.length : 0;

    return (
        <div className="pointer-events-none w-64 max-w-[calc(100vw-2rem)] rounded-panel border border-border bg-surface-raised p-4 text-foreground shadow-elevated">
            {/* Category heading */}
            <div className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }}/>

                <p className="min-w-0 break-words text-body font-medium">
                    {item.name}
                </p>
            </div>

            {/* Expense amount */}
            <p className="mt-2 break-words text-metric tabular-nums">
                {formatMoney(item.amountMinor, currency)}
            </p>

            {/* Expense details */}
            <dl className="mt-3 space-y-2 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-3">
                    <dt className="text-caption text-muted">
                        Share of expenses
                    </dt>

                    <dd className="text-body font-medium tabular-nums">
                        {item.percentage.toFixed(1)}%
                    </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <dt className="text-caption text-muted">
                        Transactions
                    </dt>

                    <dd className="text-body font-medium tabular-nums">
                        {item.transactionCount.toLocaleString("en-AU")}
                    </dd>
                </div>
            </dl>

            {/* Archived category indicator */}
            {item.kind === "category" &&
                item.category.isArchived && (
                    <p className="mt-3 border-t border-border pt-3 text-caption text-muted">
                        Archived category
                    </p>
                )}

            {/* Grouped category details */}
            {item.kind === "other" && (
                <div className="mt-3 border-t border-border pt-3">
                    <p className="mb-2 text-label text-muted">
                        Included categories ({item.categories.length})
                    </p>

                    <ul className="space-y-2">
                        {visibleCategories.map((category) => (
                            <li
                                key={category.categoryId}
                                className="flex items-start justify-between gap-3"
                            >
                                <span className="min-w-0 break-words text-caption text-muted">
                                    {category.categoryName}
                                </span>

                                <span className="shrink-0 text-caption font-medium tabular-nums">
                                    {formatMoney(category.amountMinor, currency)}
                                </span>
                            </li>
                        ))}
                    </ul>

                    {remainingCategoryCount > 0 && (
                        <p className="mt-2 text-caption text-muted">
                            +{remainingCategoryCount} more{" "}
                            {remainingCategoryCount === 1 ? "category" : "categories"}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
