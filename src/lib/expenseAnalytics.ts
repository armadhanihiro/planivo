import type { Category } from "../types/category";
import type { ExpenseClassification } from "../types/category";
import type { Transaction } from "../types/transaction";
import type { CurrencyCode } from "../types/money";
import type { PeriodSelection } from "../types/date";
import type {
    ExpenseCategoryBreakdown,
    SpendingClassificationBreakdown,
    DailyExpensePoint,
    ExpenseAnalyticsSummary,
    ExpenseAnalyticsReport,
} from "../types/expenseAnalytics";

import { DEFAULT_CURRENCY, addMoney } from "./money";
import { getTodayDate, resolvePeriodRange } from "./date";
import { filterTransactionsByDateRange } from "./transactions";
import { calculateCashFlow } from "./cashFlow";

const CLASSIFICATIONS:
    readonly ExpenseClassification[] = ["needs", "wants", "obligations", "unclassified"];

function calculatePercentage(amountMinor: number, totalMinor: number): number {
    if (totalMinor === 0) {
        return 0;
    }

    return (amountMinor / totalMinor) * 100;
}

export function calculateExpenseAnalytics(transactions: readonly Transaction[], categories: readonly Category[], currency: CurrencyCode = DEFAULT_CURRENCY): ExpenseAnalyticsSummary {
    const cashFlow = calculateCashFlow(transactions, currency);
    const totalExpenseMinor = cashFlow.expenseMinor;
    const categoryIndex = new Map<string, Category>();

    for (const category of categories) {
        if (categoryIndex.has(category.id)) {
            throw new Error(`Duplicate category: ${category.id}`);
        }

        categoryIndex.set(category.id, category);
    }

    const categoryTotals = new Map<string, ExpenseCategoryBreakdown>();
    const classificationTotals = new Map<ExpenseClassification, SpendingClassificationBreakdown>();
    const dailyTotals = new Map<string, DailyExpensePoint>();

    for (const classification of CLASSIFICATIONS) {
        classificationTotals.set(
            classification,
            {
                classification,
                amountMinor: 0,
                transactionCount: 0,
                percentage: 0,
            }
        );
    }

    for (const transaction of transactions) {
        if (transaction.type !== "expense") {
            continue;
        }

        const category = categoryIndex.get(transaction.categoryId);

        if (!category) {
            throw new Error(`Category not found: ${transaction.categoryId}`);
        }

        if (category.type !== "expense") {
            throw new Error(`Invalid expense category: ${category.id}`);
        }

        // Aggregate expenses by category.

        const categoryTotal = categoryTotals.get(category.id) ?? {
            categoryId: category.id,
            categoryName: category.name,
            classification: category.classification,
            icon: category.icon,
            color: category.color,
            isArchived: category.isArchived,
            amountMinor: 0,
            transactionCount: 0,
            percentage: 0,
        };

        categoryTotal.amountMinor = addMoney(categoryTotal.amountMinor, transaction.amountMinor);
        categoryTotal.transactionCount++;
        categoryTotals.set(category.id, categoryTotal);

        // Aggregate expenses by classification.
        const classificationTotal = classificationTotals.get(category.classification);

        if (!classificationTotal) {
            throw new Error(`Invalid expense classification: ${category.id}`);
        }

        classificationTotal.amountMinor = addMoney(classificationTotal.amountMinor, transaction.amountMinor);
        classificationTotal.transactionCount++;

        // Aggregate expenses by date.

        const dailyTotal = dailyTotals.get(transaction.date) ?? {date: transaction.date, amountMinor: 0, transactionCount: 0};

        dailyTotal.amountMinor = addMoney(dailyTotal.amountMinor, transaction.amountMinor);
        dailyTotal.transactionCount++;
        dailyTotals.set(transaction.date, dailyTotal);
    }

    const categoryBreakdown = [...categoryTotals.values()].map((item) => ({
        ...item,
        percentage: calculatePercentage(item.amountMinor, totalExpenseMinor),
    })).sort((first, second) => second.amountMinor - first.amountMinor || first.categoryId.localeCompare(second.categoryId));

    const classificationBreakdown = [...classificationTotals.values()].map((item) => ({
        ...item,
        percentage: calculatePercentage(item.amountMinor, totalExpenseMinor),
    }));

    const dailyTrend = [...dailyTotals.values()].sort((first, second) => first.date.localeCompare(second.date));

    return {
        currency,
        totalExpenseMinor,
        expenseCount: cashFlow.expenseCount,
        categoryBreakdown,
        classificationBreakdown,
        dailyTrend,
    };
}

export function calculateExpenseAnalyticsByPeriod(transactions: readonly Transaction[], categories: readonly Category[], period: PeriodSelection, referenceDate: string = getTodayDate(), currency: CurrencyCode = DEFAULT_CURRENCY): ExpenseAnalyticsReport {
    const range = resolvePeriodRange(period, referenceDate);
    const filteredTransactions = range === null ? transactions : filterTransactionsByDateRange(transactions, range);

    return {
        range,
        summary: calculateExpenseAnalytics(filteredTransactions, categories, currency),
    };
}

export function getTopExpenseCategories(summary: ExpenseAnalyticsSummary, limit: number = 5): ExpenseCategoryBreakdown[] {
    if (!Number.isSafeInteger(limit) || limit < 0) {
        throw new Error("Limit must be a non-negative integer.");
    }

    return [...summary.categoryBreakdown].sort((first, second) => second.amountMinor - first.amountMinor ||
            first.categoryId.localeCompare(second.categoryId)).slice(0, limit);
}