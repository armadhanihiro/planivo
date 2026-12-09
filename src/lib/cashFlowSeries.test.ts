import { describe, expect, it } from "vitest";

import type { Transaction } from "../types/transaction";
import type { CurrencyCode } from "../types/money";
import type { PeriodSelection } from "../types/date";
import type { CashFlowGranularity, CashFlowSeries } from "../types/cashFlowSeries";

import { calculateCashFlowSeries, calculateCashFlowSeriesByPeriod, resolveCashFlowGranularity } from "./cashFlowSeries";
import { calculateCashFlow } from "./cashFlow";
import { mockTransactions } from "../data/mockTransactions";

const NOVEMBER_RANGE = {
    startDate: "2026-11-01",
    endDate: "2026-11-30",
};

const REFERENCE_DATE = "2026-11-30";

function createIncome(id: string, date: string, amountMinor: number): Transaction {
    return {
        id,
        type: "income",
        accountId: "account-everyday",
        categoryId: "income-salary",
        currency: "AUD",
        amountMinor,
        date,
        description: "Test income",
        createdAt: `${date}T12:00:00Z`,
        updatedAt: `${date}T12:00:00Z`,
    };
}

function createExpense(id: string, date: string, amountMinor: number): Transaction {
    return {
        id,
        type: "expense",
        accountId: "account-everyday",
        categoryId: "expense-groceries",
        currency: "AUD",
        amountMinor,
        date,
        description: "Test expense",
        createdAt: `${date}T12:00:00Z`,
        updatedAt: `${date}T12:00:00Z`,
    };
}

function createTransfer(id: string, date: string, amountMinor: number): Transaction {
    return {
        id,
        type: "transfer",
        fromAccountId: "account-everyday",
        toAccountId: "account-savings",
        currency: "AUD",
        amountMinor,
        date,
        description: "Test transfer",
        createdAt: `${date}T12:00:00Z`,
        updatedAt: `${date}T12:00:00Z`,
    };
}

function getSeriesTotals(series: CashFlowSeries) {
    return series.points.reduce(
        (totals, point) => ({
            incomeMinor: totals.incomeMinor + point.incomeMinor,
            expenseMinor: totals.expenseMinor + point.expenseMinor,
            netCashFlowMinor: totals.netCashFlowMinor + point.netCashFlowMinor,
            incomeCount: totals.incomeCount + point.incomeCount,
            expenseCount: totals.expenseCount + point.expenseCount,
            transferCount: totals.transferCount + point.transferCount,
            transactionCount: totals.transactionCount + point.transactionCount,
        }),
        {
            incomeMinor: 0,
            expenseMinor: 0,
            netCashFlowMinor: 0,
            incomeCount: 0,
            expenseCount: 0,
            transferCount: 0,
            transactionCount: 0,
        }
    );
}

describe("calculateCashFlowSeries — daily aggregation", () => {
    it("creates one point for each date in the range", () => {
        const series = calculateCashFlowSeries(mockTransactions, {range: NOVEMBER_RANGE, granularity: "day"});

        expect(series.points).toHaveLength(30);
        expect(series.granularity).toBe("day");
        expect(series.currency).toBe("AUD");
    });

    it("aggregates income on the correct date", () => {
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        expect(series.points[5]).toMatchObject({
            startDate: "2026-11-06",
            endDate: "2026-11-06",
            incomeMinor: 240000,
            expenseMinor: 0,
            netCashFlowMinor: 240000,
            incomeCount: 1,
            transactionCount: 1,
        });
    });

    it("aggregates expenses on the correct date", () => {
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        expect(series.points[1]).toMatchObject({
            startDate: "2026-11-02",
            expenseMinor: 60000,
            incomeMinor: 0,
            netCashFlowMinor: -60000,
            expenseCount: 1,
        });
    });

    it("zero-fills dates without transactions", () => {
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        expect(series.points[0]).toEqual({
            startDate: "2026-11-01",
            endDate: "2026-11-01",
            incomeMinor: 0,
            expenseMinor: 0,
            netCashFlowMinor: 0,
            incomeCount: 0,
            expenseCount: 0,
            transferCount: 0,
            transactionCount: 0,
        });
    });

    it("combines multiple transactions on the same date", () => {
        const date = "2026-11-10";
        const transactions = [
            createIncome("income-1", date, 10000),
            createIncome("income-2", date, 20000),
            createExpense("expense-1", date, 5000),
        ];
        const series = calculateCashFlowSeries(transactions);

        expect(series.points[0]).toMatchObject({
            incomeMinor: 30000,
            expenseMinor: 5000,
            netCashFlowMinor: 25000,
            incomeCount: 2,
            expenseCount: 1,
            transactionCount: 3,
        });
    });

    it("handles a leap-year February", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2024-02-01",
                endDate: "2024-02-29",
            },
        });

        expect(series.points).toHaveLength(29);
        expect(series.points[28].startDate).toBe("2024-02-29");
    });

    it("handles a non-leap-year February", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2026-02-01",
                endDate: "2026-02-28",
            },
        });

        expect(series.points).toHaveLength(28);
        expect(series.points[27].endDate).toBe("2026-02-28");
    });
});

describe("calculateCashFlowSeries — weekly aggregation", () => {
    it("uses Monday-to-Sunday calendar weeks", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2026-11-02",
                endDate: "2026-11-15",
            },
            granularity: "week",
        });

        expect(series.points.map((point) => ({startDate: point.startDate, endDate: point.endDate}))).toEqual([
            {
                startDate: "2026-11-02",
                endDate: "2026-11-08",
            },
            {
                startDate: "2026-11-09",
                endDate: "2026-11-15",
            },
        ]);
    });

    it("creates six calendar buckets for November 2026", () => {
        const series = calculateCashFlowSeries(mockTransactions, {range: NOVEMBER_RANGE, granularity: "week"});
        expect(series.points).toHaveLength(6);
    });

    it("clips the first partial week", () => {
        const series = calculateCashFlowSeries([], {range: NOVEMBER_RANGE, granularity: "week"});
        expect(series.points[0]).toMatchObject({startDate: "2026-11-01", endDate: "2026-11-01"});
    });

    it("clips the final partial week", () => {
        const series = calculateCashFlowSeries([], {range: NOVEMBER_RANGE, granularity: "week"});
        expect(series.points[5]).toMatchObject({startDate: "2026-11-30", endDate: "2026-11-30"});
    });

    it("aggregates transactions into the correct week", () => {
        const series = calculateCashFlowSeries(mockTransactions, {range: NOVEMBER_RANGE, granularity: "week"});
        expect(series.points[1]).toMatchObject({
            startDate: "2026-11-02",
            endDate: "2026-11-08",
            incomeMinor: 240000,
            expenseMinor: 93000,
            netCashFlowMinor: 147000,
            incomeCount: 1,
            expenseCount: 5,
            transferCount: 1,
            transactionCount: 7,
        });
    });
});

describe("calculateCashFlowSeries — monthly aggregation", () => {
    it("aggregates a complete month", () => {
        const series = calculateCashFlowSeries(mockTransactions, {range: NOVEMBER_RANGE, granularity: "month"});

        expect(series.points).toHaveLength(1);
        expect(series.points[0]).toMatchObject({
            startDate: "2026-11-01",
            endDate: "2026-11-30",
            incomeMinor: 540000,
            expenseMinor: 238000,
            netCashFlowMinor: 302000,
            incomeCount: 4,
            expenseCount: 18,
            transferCount: 3,
            transactionCount: 25,
        });
    });

    it("handles ranges spanning multiple months", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2026-09-01",
                endDate: "2026-11-30",
            },
            granularity: "month",
        });

        expect(series.points).toHaveLength(3);
        expect(series.points.map((point) => point.endDate)).toEqual(["2026-09-30", "2026-10-31", "2026-11-30"]);
    });

    it("clips partial months", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2026-10-15",
                endDate: "2026-11-12",
            },
            granularity: "month",
        });

        expect(series.points.map((point) => ({startDate: point.startDate, endDate: point.endDate}))).toEqual([
            {
                startDate: "2026-10-15",
                endDate: "2026-10-31",
            },
            {
                startDate: "2026-11-01",
                endDate: "2026-11-12",
            },
        ]);
    });

    it("handles year boundaries", () => {
        const series = calculateCashFlowSeries([], {
            range: {
                startDate: "2026-12-01",
                endDate: "2027-02-28",
            },
            granularity: "month",
        });

        expect(series.points.map((point) => point.startDate)).toEqual(["2026-12-01", "2027-01-01", "2027-02-01"]);
    });

    it("zero-fills months without transactions", () => {
        const transactions = [
            createIncome("income-1", "2026-01-10", 100000),
            createExpense("expense-1", "2026-03-15", 20000),
        ];
        const series = calculateCashFlowSeries(transactions, { granularity: "month" });

        expect(series.points).toHaveLength(3);
        expect(series.points[1]).toMatchObject({
            startDate: "2026-02-01",
            endDate: "2026-02-28",
            incomeMinor: 0,
            expenseMinor: 0,
            transactionCount: 0,
        });
    });
});

describe("calculateCashFlowSeries — empty datasets and ranges", () => {
    it("returns an empty series without a date range", () => {
        expect(calculateCashFlowSeries([])).toEqual({
            currency: "AUD",
            granularity: "day",
            range: null,
            points: [],
        });
    });

    it("returns zero-filled points for an explicit range", () => {
        const series = calculateCashFlowSeries([], {range: NOVEMBER_RANGE});

        expect(series.points).toHaveLength(30);
        expect(series.points.every((point) => point.transactionCount === 0 && point.netCashFlowMinor === 0)).toBe(true);
    });

    it("derives the range from transaction dates", () => {
        const series = calculateCashFlowSeries(mockTransactions);
        expect(series.range).toEqual({startDate: "2026-11-02", endDate: "2026-11-28" });
        expect(series.points).toHaveLength(27);
    });

    it("excludes transactions outside the explicit range", () => {
        const series = calculateCashFlowSeries(
            mockTransactions,
            {
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-07",
                },
            }
        );

        expect(series.points).toHaveLength(2);
        expect(getSeriesTotals(series)).toMatchObject({
            incomeMinor: 240000,
            expenseMinor: 6500,
            netCashFlowMinor: 233500,
            transactionCount: 3,
        });
    });

    it("supports a single-day range", () => {
        const series = calculateCashFlowSeries(
            mockTransactions,
            {
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-06",
                },
            }
        );

        expect(series.points).toHaveLength(1);
        expect(series.points[0].incomeMinor).toBe(240000);
    });
});

describe("calculateCashFlowSeries — financial invariants", () => {
    it("excludes transfer amounts from cash flow", () => {
        const series = calculateCashFlowSeries([createTransfer("transfer-1", "2026-11-07", 50000)]);
        expect(series.points[0]).toMatchObject({
            incomeMinor: 0,
            expenseMinor: 0,
            netCashFlowMinor: 0,
            transferCount: 1,
            transactionCount: 1,
        });
    });

    it("preserves exact integer minor-unit amounts", () => {
        const series = calculateCashFlowSeries([
            createIncome("income-1", "2026-11-01", 10),
            createIncome("income-2", "2026-11-01", 20),
            createExpense("expense-1", "2026-11-01", 7),
        ]);

        expect(series.points[0]).toMatchObject({incomeMinor: 30, expenseMinor: 7, netCashFlowMinor: 23});
    });

    it("produces identical totals across granularities", () => {
        const granularities: CashFlowGranularity[] = ["day", "week", "month"];
        const totals = granularities.map((granularity) => getSeriesTotals(calculateCashFlowSeries(mockTransactions, {range: NOVEMBER_RANGE, granularity})));

        expect(totals[0]).toEqual(totals[1]);
        expect(totals[1]).toEqual(totals[2]);
    });

    it("matches the existing cash flow summary", () => {
        const summary = calculateCashFlow(mockTransactions);
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        expect(getSeriesTotals(series)).toEqual({
            incomeMinor: summary.incomeMinor,
            expenseMinor: summary.expenseMinor,
            netCashFlowMinor: summary.netCashFlowMinor,
            incomeCount: summary.incomeCount,
            expenseCount: summary.expenseCount,
            transferCount: summary.transferCount,
            transactionCount: summary.transactionCount,
        });
    });

    it("maintains the net cash flow identity for every point", () => {
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        for (const point of series.points) {
            expect(point.netCashFlowMinor).toBe(point.incomeMinor - point.expenseMinor);
        }
    });

    it("maintains the transaction count identity for every point", () => {
        const series = calculateCashFlowSeries(mockTransactions, { range: NOVEMBER_RANGE });

        for (const point of series.points) {
            expect(point.transactionCount).toBe(point.incomeCount + point.expenseCount + point.transferCount);
        }
    });
});

describe("calculateCashFlowSeries — validation and safety", () => {
    it("rejects an invalid date range", () => {
        expect(() => calculateCashFlowSeries([], {
            range: {
                startDate: "2026-11-30",
                endDate: "2026-11-01",
            },
        })).toThrow();
    });

    it("rejects invalid granularity", () => {
        expect(() => calculateCashFlowSeries([], {
            granularity: "hour" as CashFlowGranularity,
        })).toThrow();
    });

    it("rejects invalid transaction dates", () => {
        expect(() => calculateCashFlowSeries([createIncome("income-1", "2026-02-30", 10000)])).toThrow();
    });

    it("rejects invalid transaction amounts", () => {
        expect(() => calculateCashFlowSeries([createExpense("expense-1", "2026-11-01", -10000)])).toThrow();
    });

    it("rejects duplicate transaction IDs", () => {
        expect(() => calculateCashFlowSeries([
            createIncome("duplicate", "2026-11-01", 10000),
            createExpense("duplicate", "2026-11-02", 5000),
        ])).toThrow();
    });

    it("rejects currency mismatches", () => {
        const transaction: Transaction = {
            ...createIncome("income-1", "2026-11-01", 10000),
            currency: "USD" as CurrencyCode,
        };

        expect(() => calculateCashFlowSeries([transaction])).toThrow();
    });

    it("rejects unsafe integer overflow", () => {
        expect(() => calculateCashFlowSeries([
            createIncome("income-1", "2026-11-01", Number.MAX_SAFE_INTEGER),
            createIncome("income-2", "2026-11-01", 1),
        ])).toThrow();
    });

    it("rejects ranges exceeding the maximum series size", () => {
        expect(() => calculateCashFlowSeries([], {
            range: {
                startDate: "2000-01-01",
                endDate: "2050-01-01",
            },
            granularity: "day",
        })).toThrow("Cash flow series exceeds the maximum number of points.");
    });
});

describe("resolveCashFlowGranularity", () => {
    it("uses daily granularity for today", () => {
        expect(resolveCashFlowGranularity({ type: "today" })).toBe("day");
    });

    it("uses daily granularity for this week", () => {
        expect(resolveCashFlowGranularity({ type: "week" })).toBe("day");
    });

    it("uses daily granularity for this month", () => {
        expect(resolveCashFlowGranularity({ type: "month" })).toBe("day");
    });

    it("uses monthly granularity for this year", () => {
        expect(resolveCashFlowGranularity({ type: "year" })).toBe("month");
    });

    it("uses monthly granularity for all time", () => {
        expect(resolveCashFlowGranularity({ type: "all" })).toBe("month");
    });

    it("uses daily granularity for a short custom range", () => {
        expect(resolveCashFlowGranularity({
            type: "custom",
            range: {
                startDate: "2026-01-01",
                endDate: "2026-01-31",
            },
        })).toBe("day");
    });

    it("uses weekly granularity for a medium custom range", () => {
        expect(resolveCashFlowGranularity({
            type: "custom",
            range: {
                startDate: "2026-01-01",
                endDate: "2026-02-01",
            },
        })).toBe("week");
    });

    it("uses monthly granularity for a long custom range", () => {
        expect(resolveCashFlowGranularity({
            type: "custom",
            range: {
                startDate: "2026-01-01",
                endDate: "2026-06-30",
            },
        })).toBe("month");
    });

    it("rejects an invalid custom range", () => {
        expect(() => resolveCashFlowGranularity({
            type: "custom",
            range: {
                startDate: "2026-12-01",
                endDate: "2026-01-01",
            },
        })).toThrow();
    });
});

describe("calculateCashFlowSeriesByPeriod", () => {
    it("returns one daily point for today", () => {
        const series = calculateCashFlowSeriesByPeriod(mockTransactions, { type: "today" }, REFERENCE_DATE);

        expect(series.points).toHaveLength(1);
        expect(series.points[0].startDate).toBe(REFERENCE_DATE);
        expect(series.points[0].transactionCount).toBe(0);
    });

    it("returns seven daily points for this week", () => {
        const series = calculateCashFlowSeriesByPeriod(mockTransactions, { type: "week" }, REFERENCE_DATE);

        expect(series.points).toHaveLength(7);
        expect(series.range).toEqual({startDate: "2026-11-30", endDate: "2026-12-06"});
    });

    it("returns the complete monthly cash flow series", () => {
        const series = calculateCashFlowSeriesByPeriod(mockTransactions, { type: "month" }, REFERENCE_DATE);

        expect(series.points).toHaveLength(30);
        expect(getSeriesTotals(series)).toMatchObject({
            incomeMinor: 540000,
            expenseMinor: 238000,
            netCashFlowMinor: 302000,
            transactionCount: 25,
        });
    });

    it("returns monthly points for all-time reporting", () => {
        const period: PeriodSelection = {type: "all"};
        const series = calculateCashFlowSeriesByPeriod(mockTransactions, period, REFERENCE_DATE);

        expect(series.granularity).toBe("month");
        expect(series.points).toHaveLength(1);
        expect(series.points[0].incomeMinor).toBe(540000);
    });
});

describe("calculateCashFlowSeries — input immutability", () => {
    it("does not mutate or reorder input transactions", () => {
        const transactions = [
            createIncome("income-1", "2026-11-20", 10000),
            createExpense("expense-1", "2026-11-02", 5000),
        ];
        const original = structuredClone(transactions);
        const series = calculateCashFlowSeries(transactions);

        expect(transactions).toEqual(original);
        expect(series.points[0].startDate).toBe("2026-11-02");
        expect(series.points[series.points.length - 1].endDate).toBe("2026-11-20");
    });
});
