import { describe, expect, it } from "vitest";

import { mockTransactions } from "../data/mockTransactions";
import { defaultCategories } from "../data/defaultCategories";

import type { ExpenseTransaction } from "../types/transaction";
import type { ExpenseClassification } from "../types/category";

import { calculateExpenseAnalytics, calculateExpenseAnalyticsByPeriod, getTopExpenseCategories } from "./expenseAnalytics";
import { calculateCashFlow } from "./cashFlow";

const REFERENCE_DATE = "2026-11-30";

const expense: ExpenseTransaction = {
    id: "test-expense",
    type: "expense",
    accountId: "account-everyday",
    categoryId: "expense-groceries",
    amountMinor: 10000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test groceries",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

describe("calculateExpenseAnalytics", () => {
    it("returns an empty summary without transactions", () => {
        const result = calculateExpenseAnalytics([], defaultCategories);

        expect(result.totalExpenseMinor).toBe(0);
        expect(result.expenseCount).toBe(0);
        expect(result.categoryBreakdown).toEqual([]);
        expect(result.dailyTrend).toEqual([]);
    });

    it("includes all four classifications for empty data", () => {
        const result = calculateExpenseAnalytics([], defaultCategories);
        expect(result.classificationBreakdown).toHaveLength(4);

        for (const item of result.classificationBreakdown) {
            expect(item.amountMinor).toBe(0);
            expect(item.transactionCount).toBe(0);
            expect(item.percentage).toBe(0);
        }
    });

    it("calculates total mock expenses", () => {
        const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);

        expect(result.totalExpenseMinor).toBe(238000);
        expect(result.expenseCount).toBe(18);
    });

    it("ignores income and transfer transactions", () => {
        const transactions = mockTransactions.filter((item) => item.type !== "expense");
        const result = calculateExpenseAnalytics(transactions, defaultCategories);

        expect(result.totalExpenseMinor).toBe(0);
        expect(result.expenseCount).toBe(0);
        expect(result.categoryBreakdown).toEqual([]);
    });

    it("does not mutate input data", () => {
        const originalTransactions = structuredClone(mockTransactions);
        const originalCategories = structuredClone(defaultCategories);
        calculateExpenseAnalytics(mockTransactions, defaultCategories);

        expect(mockTransactions).toEqual(originalTransactions);
        expect(defaultCategories).toEqual(originalCategories);
    });
});

describe("category breakdown", () => {
    const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);

    it("returns all used expense categories", () => {
        expect(result.categoryBreakdown).toHaveLength(11);
    });

    it("sorts categories by descending expense amount", () => {
        const amounts = result.categoryBreakdown.map((item) => item.amountMinor);
        expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    });

    it("identifies housing as the largest expense", () => {
        expect(result.categoryBreakdown[0]).toMatchObject({
            categoryId: "expense-housing",
            categoryName: "Housing",
            amountMinor: 120000,
            transactionCount: 2,
            classification: "needs",
        });
    });

    it("aggregates groceries correctly", () => {
        const groceries = result.categoryBreakdown.find((item) => item.categoryId === "expense-groceries");
        expect(groceries).toMatchObject({amountMinor: 38000, transactionCount: 4});
    });

    it("calculates category percentages", () => {
        const housing = result.categoryBreakdown[0]!;
        expect(housing.percentage).toBeCloseTo(50.420168, 5);
    });

    it("reconciles category totals with total expenses", () => {
        const total = result.categoryBreakdown.reduce((sum, item) => sum + item.amountMinor, 0);
        expect(total).toBe(result.totalExpenseMinor);
    });

    it("reconciles category percentages to 100 percent", () => {
        const total = result.categoryBreakdown.reduce((sum, item) => sum + item.percentage, 0);
        expect(total).toBeCloseTo(100, 8);
    });

    it("includes archived categories in historical analytics", () => {
        const categories = defaultCategories.map((category) => ({...category, isArchived: category.id === "expense-groceries"}));
        const summary = calculateExpenseAnalytics([expense], categories);

        expect(summary.categoryBreakdown[0]).toMatchObject({categoryId: "expense-groceries", isArchived: true, amountMinor: 10000});
    });

    it("excludes unused categories", () => {
        const summary = calculateExpenseAnalytics([expense], defaultCategories);
        expect(summary.categoryBreakdown).toHaveLength(1);
    });
});

describe("classification breakdown", () => {
    const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);
    const expected: [ExpenseClassification, number, number][] = [
        ["needs", 192500, 12],
        ["wants", 33500, 5],
        ["obligations", 12000, 1],
        ["unclassified", 0, 0],
    ];

    it.each(expected)("calculates %s expenses", (classification, amountMinor, count) => {
        const item = result.classificationBreakdown.find((entry) => entry.classification === classification);
        expect(item).toMatchObject({amountMinor, transactionCount: count});
    });

    it("reconciles classification amounts", () => {
        const total = result.classificationBreakdown.reduce((sum, item) => sum + item.amountMinor, 0);
        expect(total).toBe(result.totalExpenseMinor);
    });

    it("reconciles classification percentages", () => {
        const total = result.classificationBreakdown.reduce((sum, item) => sum + item.percentage, 0);
        expect(total).toBeCloseTo(100, 8);
    });

    it("supports unclassified expenses", () => {
        const summary = calculateExpenseAnalytics([{...expense, categoryId: "expense-other"}], defaultCategories);
        const unclassified = summary.classificationBreakdown.find((item) => item.classification === "unclassified");

        expect(unclassified).toMatchObject({amountMinor: 10000, transactionCount: 1, percentage: 100});
    });
});

describe("daily spending trends", () => {
    it("aggregates expenses occurring on the same date", () => {
        const result = calculateExpenseAnalytics(
            [
                expense,
                {
                    ...expense,
                    id: "second-expense",
                    amountMinor: 5000,
                },
            ],
            defaultCategories
        );
        expect(result.dailyTrend).toEqual([{ date: "2026-11-15", amountMinor: 15000, transactionCount: 2}]);
    });

    it("sorts daily trends chronologically", () => {
        const result = calculateExpenseAnalytics(
            [
                expense,
                {
                    ...expense,
                    id: "earlier-expense",
                    date: "2026-11-01",
                },
            ],
            defaultCategories
        );

        expect(result.dailyTrend.map((item) => item.date)).toEqual(["2026-11-01", "2026-11-15"]);
    });

    it("reconciles daily totals with total expenses", () => {
        const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);
        const total = result.dailyTrend.reduce((sum, item) => sum + item.amountMinor, 0);

        expect(total).toBe(result.totalExpenseMinor);
    });

    it("reconciles daily transaction counts", () => {
        const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);
        const count = result.dailyTrend.reduce((sum, item) => sum + item.transactionCount, 0);

        expect(count).toBe(result.expenseCount);
    });
});

describe("getTopExpenseCategories", () => {
    const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);

    it("returns five categories by default", () => {
        expect(getTopExpenseCategories(result)).toHaveLength(5);
    });

    it("returns the correct top three categories", () => {
        const top = getTopExpenseCategories(result, 3);
        expect(top.map((item) => item.categoryId)).toEqual(["expense-housing", "expense-groceries", "expense-fuel"]);
    });

    it("returns all categories when limit exceeds available data", () => {
        expect(getTopExpenseCategories(result, 100)).toHaveLength(11);
    });

    it("returns an empty array for zero limit", () => {
        expect(getTopExpenseCategories(result, 0)).toEqual([]);
    });

    it.each([-1, 1.5, NaN, Infinity])("rejects invalid limit: %s", (limit) => {
        expect(() => getTopExpenseCategories(result, limit)).toThrow();
    });
});

describe("calculateExpenseAnalyticsByPeriod", () => {
    it("calculates monthly expense analytics", () => {
        const report = calculateExpenseAnalyticsByPeriod(mockTransactions, defaultCategories, { type: "month" }, REFERENCE_DATE);
        
        expect(report.range).toEqual({startDate: "2026-11-01", endDate: "2026-11-30"});
        expect(report.summary.totalExpenseMinor).toBe(238000);
    });

    it("supports all-time analytics", () => {
        const report = calculateExpenseAnalyticsByPeriod(mockTransactions, defaultCategories, { type: "all" }, REFERENCE_DATE);

        expect(report.range).toBeNull();
        expect(report.summary).toEqual(calculateExpenseAnalytics(mockTransactions, defaultCategories));
    });

    it("supports custom date ranges", () => {
        const report = calculateExpenseAnalyticsByPeriod(
            mockTransactions,
            defaultCategories,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-07",
                },
            },
            REFERENCE_DATE
        );

        expect(report.summary.totalExpenseMinor).toBe(6500);
        expect(report.summary.expenseCount).toBe(1);
    });

    it("returns empty analytics for periods without expenses", () => {
        const report = calculateExpenseAnalyticsByPeriod(mockTransactions, defaultCategories, { type: "month" }, "2026-12-15");

        expect(report.summary.totalExpenseMinor).toBe(0);
        expect(report.summary.categoryBreakdown).toEqual([]);
    });

    it("rejects invalid custom periods", () => {
        expect(() => calculateExpenseAnalyticsByPeriod(
            mockTransactions,
            defaultCategories,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-30",
                    endDate: "2026-11-01",
                },
            },
            REFERENCE_DATE
        )).toThrow();
    });
});

describe("expense analytics validation", () => {
    it("rejects missing expense categories", () => {
        expect(() => calculateExpenseAnalytics(
            [{
                ...expense,
                categoryId: "missing-category",
            }],
            defaultCategories
        )).toThrow();
    });

    it("rejects income categories assigned to expenses", () => {
        expect(() => calculateExpenseAnalytics(
            [{
                ...expense,
                categoryId: "income-salary",
            }],
            defaultCategories
        )).toThrow();
    });

    it("rejects duplicate category IDs", () => {
        expect(() => calculateExpenseAnalytics(
            [expense],
            [
                ...defaultCategories,
                defaultCategories[0]!,
            ]
        )).toThrow();
    });

    it("rejects duplicate transactions", () => {
        expect(() => calculateExpenseAnalytics([expense, expense], defaultCategories)).toThrow();
    });

    it("rejects invalid expense amounts", () => {
        expect(() => calculateExpenseAnalytics([{...expense, amountMinor: -100}], defaultCategories)).toThrow();
    });
});

describe("financial reconciliation", () => {
    it("matches the Cash Flow Engine expense total", () => {
        const analytics = calculateExpenseAnalytics(mockTransactions, defaultCategories);
        const cashFlow = calculateCashFlow(mockTransactions);

        expect(analytics.totalExpenseMinor).toBe(cashFlow.expenseMinor);
        expect(analytics.expenseCount).toBe(cashFlow.expenseCount);
    });

    it("reconciles transaction counts across all breakdowns", () => {
        const result = calculateExpenseAnalytics(mockTransactions, defaultCategories);
        const categoryCount = result.categoryBreakdown.reduce((sum, item) => sum + item.transactionCount, 0);
        const classificationCount = result.classificationBreakdown.reduce((sum, item) => sum + item.transactionCount, 0);
        const dailyCount = result.dailyTrend.reduce((sum, item) => sum + item.transactionCount, 0);

        expect(categoryCount).toBe(result.expenseCount);
        expect(classificationCount).toBe(result.expenseCount);
        expect(dailyCount).toBe(result.expenseCount);
    });
});