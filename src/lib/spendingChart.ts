
import type { ExpenseAnalyticsSummary, ExpenseCategoryBreakdown } from "../types/expenseAnalytics";
import type {
    SpendingChartCategoryItem,
    SpendingChartOtherItem,
    SpendingChartItem,
    SpendingChartData,
    SpendingChartOptions,
} from "../types/spendingChart";

import { SPENDING_CHART_COLORS } from "../config/chart";

import { addMoney, sumMoney } from "./money";

export const DEFAULT_MAX_VISIBLE_CATEGORIES = 6;

const OTHER_CATEGORY_ID = "group:other";
const OTHER_CATEGORY_NAME = "Other categories";
const OTHER_CATEGORY_COLOR = SPENDING_CHART_COLORS.other;

function calculatePercentage(amountMinor: number, totalExpenseMinor: number): number {
    if (totalExpenseMinor === 0) {
        return 0;
    }

    return (amountMinor / totalExpenseMinor) * 100;
}

function validateSummary(summary: ExpenseAnalyticsSummary): void {
    if (!Number.isSafeInteger(summary.totalExpenseMinor) || summary.totalExpenseMinor < 0) {
        throw new Error("Invalid total expense amount.");
    }

    if (!Number.isSafeInteger(summary.expenseCount) || summary.expenseCount < 0) {
        throw new Error("Invalid expense count.");
    }

    const categoryIds = new Set<string>();
    let totalAmountMinor = 0;
    let totalTransactionCount = 0;

    for (const category of summary.categoryBreakdown) {
        if (categoryIds.has(category.categoryId)) {
            throw new Error(`Duplicate spending category: ${category.categoryId}`);
        }

        categoryIds.add(category.categoryId);

        if (!Number.isSafeInteger(category.amountMinor) || category.amountMinor <= 0) {
            throw new Error(`Invalid category amount: ${category.categoryId}`);
        }

        if (!Number.isSafeInteger(category.transactionCount) || category.transactionCount <= 0) {
            throw new Error(`Invalid category transaction count: ${category.categoryId}`);
        }

        totalAmountMinor = addMoney(totalAmountMinor, category.amountMinor);
        totalTransactionCount = addMoney(totalTransactionCount, category.transactionCount);
    }

    if (totalAmountMinor !== summary.totalExpenseMinor) {
        throw new Error("Spending category amounts do not match total expenses.");
    }

    if (totalTransactionCount !== summary.expenseCount) {
        throw new Error("Spending category counts do not match expense count.");
    }
}

function createCategoryItem(category: ExpenseCategoryBreakdown, totalExpenseMinor: number): SpendingChartCategoryItem {
    return {
        id: `category:${category.categoryId}`,
        kind: "category",
        name: category.categoryName,
        color: category.color,
        amountMinor: category.amountMinor,
        transactionCount: category.transactionCount,
        percentage: calculatePercentage(category.amountMinor, totalExpenseMinor),
        category,
    };
}

function createOtherItem(categories: ExpenseCategoryBreakdown[], totalExpenseMinor: number): SpendingChartOtherItem {
    const amountMinor = sumMoney(categories.map((category) => category.amountMinor));
    const transactionCount = sumMoney(categories.map((category) => category.transactionCount));

    return {
        id: OTHER_CATEGORY_ID,
        kind: "other",
        name: OTHER_CATEGORY_NAME,
        color: OTHER_CATEGORY_COLOR,
        amountMinor,
        transactionCount,
        percentage: calculatePercentage(amountMinor, totalExpenseMinor),
        categories,
    };
}

export function createSpendingChartData(summary: ExpenseAnalyticsSummary, options: SpendingChartOptions = {}): SpendingChartData {
    const maxVisibleCategories = options.maxVisibleCategories ?? DEFAULT_MAX_VISIBLE_CATEGORIES;

    if (!Number.isSafeInteger(maxVisibleCategories) || maxVisibleCategories < 1) {
        throw new Error("Maximum visible categories must be a positive integer.");
    }

    validateSummary(summary);

    const categories = summary.categoryBreakdown.map((category) => ({ ...category })).sort((first, second) =>
        second.amountMinor - first.amountMinor || first.categoryId.localeCompare(second.categoryId),
    );

    const visibleCategories = categories.slice(0, maxVisibleCategories);
    const remainingCategories = categories.slice(maxVisibleCategories);
    const items: SpendingChartItem[] = visibleCategories.map((category) => createCategoryItem(category, summary.totalExpenseMinor));

    if (remainingCategories.length > 0) {
        items.push(createOtherItem(remainingCategories, summary.totalExpenseMinor));
    }

    return {
        currency: summary.currency,
        totalExpenseMinor: summary.totalExpenseMinor,
        expenseCount: summary.expenseCount,
        categoryCount: categories.length,
        items,
        categories,
    };
}
