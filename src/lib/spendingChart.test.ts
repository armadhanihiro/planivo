
import { describe, expect, it } from "vitest";

import { createSpendingChartData, DEFAULT_MAX_VISIBLE_CATEGORIES } from "./spendingChart";
import { calculateExpenseAnalytics } from "./expenseAnalytics";

import { mockTransactions } from "../data/mockTransactions";
import { defaultCategories } from "../data/defaultCategories";

import type { ExpenseAnalyticsSummary, ExpenseCategoryBreakdown } from "../types/expenseAnalytics";

function createCategory(id: string, amountMinor: number, transactionCount: number = 1, overrides: Partial<ExpenseCategoryBreakdown> = {}): ExpenseCategoryBreakdown {
    return {
        categoryId: id,
        categoryName: `Category ${id}`,
        classification: "needs",
        icon: "shopping-basket",
        color: "#38785e",
        isArchived: false,
        amountMinor,
        transactionCount,
        percentage: 0,
        ...overrides,
    };
}

function createSummary(categories: ExpenseCategoryBreakdown[] = [], overrides: Partial<ExpenseAnalyticsSummary> = {}): ExpenseAnalyticsSummary {
    const totalExpenseMinor = categories.reduce((total, category) => total + category.amountMinor, 0);
    const expenseCount = categories.reduce((total, category) => total + category.transactionCount, 0);

    return {
        currency: "AUD",
        totalExpenseMinor,
        expenseCount,
        categoryBreakdown: categories.map((category) => ({
            ...category,
            percentage: totalExpenseMinor === 0 ? 0 : (category.amountMinor / totalExpenseMinor) * 100,
        })),
        classificationBreakdown: [],
        dailyTrend: [],
        ...overrides,
    };
}

function createCategories(count: number): ExpenseCategoryBreakdown[] {
    return Array.from({ length: count }, (_, index) => createCategory(`category-${index + 1}`, (count - index) * 1000));
}

describe("createSpendingChartData", () => {
    describe("basic transformation", () => {
        it("returns empty chart data for an empty summary", () => {
            const result = createSpendingChartData(createSummary());

            expect(result).toEqual({
                currency: "AUD",
                totalExpenseMinor: 0,
                expenseCount: 0,
                categoryCount: 0,
                items: [],
                categories: [],
            });
        });

        it("preserves the summary currency", () => {
            const result = createSpendingChartData(createSummary());
            expect(result.currency).toBe("AUD");
        });

        it("creates one item for a single category", () => {
            const result = createSpendingChartData(createSummary([createCategory("housing", 120000)]));

            expect(result.items).toHaveLength(1);
            expect(result.categoryCount).toBe(1);
        });

        it("assigns 100 percent to a single category", () => {
            const result = createSpendingChartData(createSummary([createCategory("housing", 120000)]));
            expect(result.items[0].percentage).toBe(100);
        });

        it("preserves category metadata", () => {
            const category = createCategory(
                "housing",
                120000,
                2,
                {
                    categoryName: "Housing",
                    icon: "house",
                    color: "#3b82f6",
                },
            );
            const result = createSpendingChartData(createSummary([category]));

            expect(result.items[0]).toMatchObject({
                id: "category:housing",
                kind: "category",
                name: "Housing",
                color: "#3b82f6",
                amountMinor: 120000,
                transactionCount: 2,
                percentage: 100,
                category: {
                    categoryId: "housing",
                    icon: "house",
                    classification: "needs",
                },
            });
        });

        it("preserves archived expense categories", () => {
            const result = createSpendingChartData(createSummary([createCategory("archived", 5000, 1, {isArchived: true})]));

            expect(result.categories[0].isArchived).toBe(true);
            expect(result.items[0]).toMatchObject({kind: "category", category: {isArchived: true}});
        });

        it("preserves the original expense count", () => {
            const result = createSpendingChartData(createSummary([createCategory("housing", 120000, 2), createCategory("groceries", 38000, 4)]));
            expect(result.expenseCount).toBe(6);
        });

        it("preserves one-cent expense amounts", () => {
            const result = createSpendingChartData(createSummary([ createCategory("small", 1)]));

            expect(result.totalExpenseMinor).toBe(1);
            expect(result.items[0].amountMinor).toBe(1);
        });
    });

    describe("category grouping", () => {
        it("uses six visible categories by default", () => {
            expect(DEFAULT_MAX_VISIBLE_CATEGORIES).toBe(6);
        });

        it("does not group fewer than six categories", () => {
            const result = createSpendingChartData(createSummary(createCategories(5)));

            expect(result.items).toHaveLength(5);
            expect(result.items.every((item) => item.kind === "category")).toBe(true);
        });

        it("does not group exactly six categories", () => {
            const result = createSpendingChartData(createSummary(createCategories(6)));

            expect(result.items).toHaveLength(6);
            expect(result.items.some((item) => item.kind === "other")).toBe(false);
        });

        it("groups the seventh category into Other", () => {
            const result = createSpendingChartData(createSummary(createCategories(7)));

            expect(result.items).toHaveLength(7);
            expect(result.items[6]).toMatchObject({
                id: "group:other",
                kind: "other",
                name: "Other categories",
                amountMinor: 1000,
                transactionCount: 1,
            });
        });

        it("groups all remaining categories into one item", () => {
            const result = createSpendingChartData(createSummary(createCategories(10)));

            expect(result.items).toHaveLength(7);
            expect(result.items[6]).toMatchObject({
                kind: "other",
                amountMinor: 10000,
                transactionCount: 4,
            });
        });

        it("supports a custom visible category limit", () => {
            const result = createSpendingChartData(createSummary(createCategories(5)), { maxVisibleCategories: 2 });

            expect(result.items).toHaveLength(3);
            expect(result.items[2]).toMatchObject({
                kind: "other",
                amountMinor: 6000,
                transactionCount: 3,
            });
        });

        it("supports a limit of one visible category", () => {
            const result = createSpendingChartData(createSummary(createCategories(4)), { maxVisibleCategories: 1 });

            expect(result.items).toHaveLength(2);
            expect(result.items[0].amountMinor).toBe(4000);
            expect(result.items[1].amountMinor).toBe(6000);
        });

        it("does not group when the limit exceeds the category count", () => {
            const result = createSpendingChartData(createSummary(createCategories(4)), { maxVisibleCategories: 20 });

            expect(result.items).toHaveLength(4);
            expect(result.items.every((item) => item.kind === "category")).toBe(true);
        });
    });

    describe("sorting and identity", () => {
        it("sorts categories by descending expense amount", () => {
            const result = createSpendingChartData(
                createSummary([
                    createCategory("small", 1000),
                    createCategory("large", 9000),
                    createCategory("medium", 5000),
                ]),
            );

            expect(result.items.map((item) => item.amountMinor)).toEqual([9000, 5000, 1000]);
        });

        it("uses category ID as a deterministic tie breaker", () => {
            const result = createSpendingChartData(
                createSummary([
                    createCategory("c", 5000),
                    createCategory("a", 5000),
                    createCategory("b", 5000),
                ]),
            );

            expect(result.items.map((item) => item.id)).toEqual(["category:a", "category:b", "category:c"]);
        });

        it("keeps Other as the final item", () => {
            const result = createSpendingChartData(createSummary(createCategories(5)), { maxVisibleCategories: 1 });

            expect(result.items[1].kind).toBe("other");
            expect(result.items[1].amountMinor).toBeGreaterThan(result.items[0].amountMinor);
        });

        it("prevents category and group identifier collisions", () => {
            const result = createSpendingChartData(createSummary([createCategory("group:other", 9000), createCategory("another", 1000)]), { maxVisibleCategories: 1 });
            expect(result.items.map((item) => item.id)).toEqual(["category:group:other", "group:other"]);
        });

        it("preserves all original categories after grouping", () => {
            const result = createSpendingChartData(createSummary(createCategories(10)));

            expect(result.categoryCount).toBe(10);
            expect(result.categories).toHaveLength(10);
            expect(result.items).toHaveLength(7);
        });
    });

    describe("financial reconciliation", () => {
        it("reconciles chart amounts with total expenses", () => {
            const result = createSpendingChartData(createSummary(createCategories(12)));
            const chartTotal = result.items.reduce((total, item) => total + item.amountMinor, 0);

            expect(chartTotal).toBe(result.totalExpenseMinor);
        });

        it("reconciles chart transaction counts", () => {
            const result = createSpendingChartData(
                createSummary([
                    createCategory("a", 10000, 4),
                    createCategory("b", 5000, 3),
                    createCategory("c", 1000, 2),
                ]),
                { maxVisibleCategories: 1 },
            );
            const chartCount = result.items.reduce((total, item) => total + item.transactionCount, 0);

            expect(chartCount).toBe(result.expenseCount);
            expect(chartCount).toBe(9);
        });

        it("reconciles chart percentages to approximately 100", () => {
            const result = createSpendingChartData(createSummary(createCategories(11)));
            const percentage = result.items.reduce((total, item) => total + item.percentage, 0);

            expect(percentage).toBeCloseTo(100, 10);
        });

        it("does not round individual percentages prematurely", () => {
            const result = createSpendingChartData(
                createSummary([
                    createCategory("a", 100),
                    createCategory("b", 100),
                    createCategory("c", 100),
                ]),
            );

            expect(result.items[0].percentage).toBeCloseTo(100 / 3, 10);
            expect(result.items[0].percentage).not.toBe(33.3);
        });

        it("calculates grouped percentages from grouped amounts", () => {
            const result = createSpendingChartData(
                createSummary([
                    createCategory("a", 5000),
                    createCategory("b", 3000),
                    createCategory("c", 2000),
                ]),
                { maxVisibleCategories: 1 },
            );

            expect(result.items[1]).toMatchObject({kind: "other", amountMinor: 5000, percentage: 50});
        });
    });

    describe("input validation", () => {
        it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])("rejects invalid category limit %s", (limit) => {
            expect(() => createSpendingChartData(createSummary(), {maxVisibleCategories: limit})).toThrow("Maximum visible categories must be a positive integer.");
        });

        it("rejects a negative total expense amount", () => {
            expect(() => createSpendingChartData(createSummary([], {totalExpenseMinor: -100}))).toThrow("Invalid total expense amount.");
        });

        it("rejects duplicate category IDs", () => {
            expect(() => createSpendingChartData(
                createSummary([createCategory("duplicate", 1000), createCategory("duplicate", 2000)]),
            )).toThrow("Duplicate spending category:");
        });

        it("rejects a zero category amount", () => {
            expect(() => createSpendingChartData(
                createSummary([createCategory("invalid", 0)]),
            )).toThrow("Invalid category amount:");
        });

        it("rejects inconsistent expense amounts", () => {
            expect(() => createSpendingChartData(
                createSummary(
                    [createCategory("a", 1000)],
                    { totalExpenseMinor: 2000 },
                ),
            )).toThrow("Spending category amounts do not match total expenses.");
        });

        it("rejects inconsistent expense counts", () => {
            expect(() => createSpendingChartData(
                createSummary(
                    [createCategory("a", 1000)],
                    { expenseCount: 2 },
                ),
            )).toThrow("Spending category counts do not match expense count.");
        });
    });

    describe("immutability", () => {
        it("does not mutate the original summary", () => {
            const summary = createSummary([
                createCategory("small", 1000),
                createCategory("large", 9000),
                createCategory("medium", 5000),
            ]);

            const snapshot = structuredClone(summary);
            createSpendingChartData(summary, {maxVisibleCategories: 1});

            expect(summary).toEqual(snapshot);
        });

        it("creates independent category objects", () => {
            const summary = createSummary([createCategory("housing", 120000)]);
            const result = createSpendingChartData(summary);

            expect(result.categories).not.toBe(summary.categoryBreakdown);
            expect(result.categories[0]).not.toBe(summary.categoryBreakdown[0]);
            result.categories[0].categoryName = "Changed";
            expect(summary.categoryBreakdown[0].categoryName).toBe("Category housing");
        });
    });

    describe("real dataset integration", () => {
        it("transforms the Planivo demo expense analytics", () => {
            const analytics = calculateExpenseAnalytics(mockTransactions, defaultCategories);
            const result = createSpendingChartData(analytics);

            expect(result.currency).toBe("AUD");
            expect(result.totalExpenseMinor).toBe(238000);
            expect(result.expenseCount).toBe(18);
            expect(result.categoryCount).toBe(11);
            expect(result.items).toHaveLength(7);
            expect(result.items[0]).toMatchObject({kind: "category", name: "Housing", amountMinor: 120000});
            expect(result.items[6]).toMatchObject({kind: "other", amountMinor: 24500, transactionCount: 6});
        });

        it("reconciles all demo expenses across different limits", () => {
            const analytics = calculateExpenseAnalytics(mockTransactions, defaultCategories);

            for (const limit of [1, 3, 6, 11, 20]) {
                const result = createSpendingChartData(analytics, { maxVisibleCategories: limit },);

                expect(result.items.reduce((total, item) => total + item.amountMinor, 0)).toBe(analytics.totalExpenseMinor);
                expect(result.items.reduce((total, item) => total + item.transactionCount, 0)).toBe(analytics.expenseCount);
                expect(result.items.reduce((total, item) => total + item.percentage, 0)).toBeCloseTo(100, 10);
                expect(result.categories).toHaveLength(11);
            }
        });
    });
});
