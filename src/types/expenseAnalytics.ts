import type { CurrencyCode } from "./money";
import type { DateRange } from "./date";
import type { ExpenseClassification } from "./category";

export type ExpenseCategoryBreakdown = {
    categoryId: string;
    categoryName: string;
    classification: ExpenseClassification;
    icon: string;
    color: string;
    isArchived: boolean;
    amountMinor: number;
    transactionCount: number;
    percentage: number;
};

export type SpendingClassificationBreakdown = {
    classification: ExpenseClassification;
    amountMinor: number;
    transactionCount: number;
    percentage: number;
};

export type DailyExpensePoint = {
    date: string;
    amountMinor: number;
    transactionCount: number;
};

export type ExpenseAnalyticsSummary = {
    currency: CurrencyCode;
    totalExpenseMinor: number;
    expenseCount: number;
    categoryBreakdown: ExpenseCategoryBreakdown[];
    classificationBreakdown: SpendingClassificationBreakdown[];
    dailyTrend: DailyExpensePoint[];
};

export type ExpenseAnalyticsReport = {
    range: DateRange | null;
    summary: ExpenseAnalyticsSummary;
};