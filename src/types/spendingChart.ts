
import type { CurrencyCode } from "./money";
import type { ExpenseCategoryBreakdown } from "./expenseAnalytics";

type SpendingChartItemBase = {
    id: string;
    name: string;
    color: string;
    amountMinor: number;
    transactionCount: number;
    percentage: number;
};

export type SpendingChartCategoryItem =
    SpendingChartItemBase & {
        kind: "category";
        category: ExpenseCategoryBreakdown;
    };

export type SpendingChartOtherItem =
    SpendingChartItemBase & {
        kind: "other";
        categories: ExpenseCategoryBreakdown[];
    };

export type SpendingChartItem =
    | SpendingChartCategoryItem
    | SpendingChartOtherItem;

export type SpendingChartData = {
    currency: CurrencyCode;
    totalExpenseMinor: number;
    expenseCount: number;
    categoryCount: number;
    items: SpendingChartItem[];
    categories: ExpenseCategoryBreakdown[];
};

export type SpendingChartOptions = {
    maxVisibleCategories?: number;
};
