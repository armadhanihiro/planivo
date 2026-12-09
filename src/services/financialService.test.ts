import { describe, expect, it } from "vitest";

import { demoDataset, DEMO_REFERENCE_DATE } from "../data/demoDataset";

import { getFinancialOverview } from "./financialService";

describe("getFinancialOverview", () => {
    it("returns a complete financial overview", () => {
        const result = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);

        expect(result.currency).toBe("AUD");
        expect(result.asOfDate).toBe("2026-11-30");
        expect(result.range).toEqual({startDate: "2026-11-01", endDate: "2026-11-30"});
        expect(result.totalBalanceMinor).toBe(1167000);
        expect(result.cashFlow.incomeMinor).toBe(540000);
        expect(result.cashFlow.expenseMinor).toBe(238000);
        expect(result.cashFlow.netCashFlowMinor).toBe(302000);
        expect(result.expenseAnalytics.totalExpenseMinor).toBe(238000);
    });

    it("returns all account overviews", () => {
        const result = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);
        expect(result.accounts).toHaveLength(3);
    });

    it("combines account metadata with calculated balances", () => {
        const result = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);
        const everyday = result.accounts.find((item) => item.account.id === "account-everyday");

        expect(everyday?.account.name).toBe("Everyday Account");
        expect(everyday?.balance.balanceMinor).toBe(453000);
    });

    it("reconciles total balance with account balances", () => {
        const result = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);
        const total = result.accounts.reduce((sum, item) => sum + item.balance.balanceMinor, 0);

        expect(total).toBe(result.totalBalanceMinor);
    });

    it("keeps total balance independent of period selection", () => {
        const monthly = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);
        const daily = getFinancialOverview(demoDataset, { type: "today" }, DEMO_REFERENCE_DATE);

        expect(daily.totalBalanceMinor).toBe(monthly.totalBalanceMinor);
        expect(daily.accounts).toEqual(monthly.accounts);
        expect(daily.cashFlow.incomeMinor).toBe(0);
        expect(daily.cashFlow.expenseMinor).toBe(0);
        expect(monthly.cashFlow.incomeMinor).toBe(540000);
    });

    it("supports weekly financial reports", () => {
        const result = getFinancialOverview(demoDataset, { type: "week" }, DEMO_REFERENCE_DATE);

        expect(result.range).toEqual({startDate: "2026-11-30", endDate: "2026-12-06"});
        expect(result.cashFlow.transactionCount).toBe(0);
        expect(result.totalBalanceMinor).toBe(1167000);
    });

    it("supports all-time financial reports", () => {
        const result = getFinancialOverview(demoDataset, { type: "all" }, DEMO_REFERENCE_DATE);

        expect(result.range).toBeNull();
        expect(result.cashFlow.transactionCount).toBe(25);
    });

    it("supports custom date ranges", () => {
        const result = getFinancialOverview(
            demoDataset,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-07",
                },
            },
            DEMO_REFERENCE_DATE
        );

        expect(result.cashFlow.incomeMinor).toBe(240000);
        expect(result.cashFlow.expenseMinor).toBe(6500);
        expect(result.cashFlow.netCashFlowMinor).toBe(233500);
        expect(result.expenseAnalytics.totalExpenseMinor).toBe(6500);
        expect(result.totalBalanceMinor).toBe(1167000);
    });

    it("reconciles cash flow and expense analytics", () => {
        const result = getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);

        expect(result.cashFlow.expenseMinor).toBe(result.expenseAnalytics.totalExpenseMinor);
        expect(result.cashFlow.expenseCount).toBe(result.expenseAnalytics.expenseCount);
    });

    it("supports datasets without transactions", () => {
        const result = getFinancialOverview(
            {
                ...demoDataset,
                transactions: [],
            },
            { type: "month" },
            DEMO_REFERENCE_DATE
        );

        expect(result.totalBalanceMinor).toBe(865000);
        expect(result.cashFlow.netCashFlowMinor).toBe(0);
        expect(result.cashFlow.cashFlowRate).toBeNull();
    });

    it("supports completely empty datasets", () => {
        const result = getFinancialOverview(
            {
                accounts: [],
                categories: [],
                transactions: [],
            },
            { type: "month" },
            DEMO_REFERENCE_DATE
        );

        expect(result.totalBalanceMinor).toBe(0);
        expect(result.accounts).toEqual([]);
        expect(result.cashFlow.transactionCount).toBe(0);
    });

    it("includes archived accounts in total balance", () => {
        const result = getFinancialOverview(
            {
                ...demoDataset,
                accounts: demoDataset.accounts.map(
                    (account) => ({
                        ...account,
                        isArchived:
                            account.id === "account-savings",
                    })
                ),
            },
            { type: "month" },
            DEMO_REFERENCE_DATE
        );

        expect(result.totalBalanceMinor).toBe(1167000);
        expect(result.accounts).toHaveLength(3);
    });

    it("rejects invalid datasets before calculation", () => {
        expect(() => getFinancialOverview(
            {
                ...demoDataset,
                accounts: [],
            },
            { type: "month" },
            DEMO_REFERENCE_DATE
        )).toThrow("Invalid financial dataset");
    });

    it("rejects duplicate transactions", () => {
        expect(() => getFinancialOverview(
            {
                ...demoDataset,
                transactions: [
                    ...demoDataset.transactions,
                    demoDataset.transactions[0]!,
                ],
            },
            { type: "month" },
            DEMO_REFERENCE_DATE
        )).toThrow("Invalid financial dataset");
    });

    it("rejects invalid reference dates", () => {
        expect(() => getFinancialOverview(demoDataset, { type: "month" }, "invalid")).toThrow("Invalid reference date");
    });

    it("rejects invalid custom date ranges", () => {
        expect(() => getFinancialOverview(
            demoDataset,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-30",
                    endDate: "2026-11-01",
                },
            },
            DEMO_REFERENCE_DATE
        )).toThrow();
    });

    it("does not mutate the original dataset", () => {
        const original = structuredClone(demoDataset);
        getFinancialOverview(demoDataset, { type: "month" }, DEMO_REFERENCE_DATE);

        expect(demoDataset).toEqual(original);
    });
});

describe("getFinancialOverview — cash flow series", () => {
    const referenceDate = "2026-11-30";

    it("includes cash flow series in the financial overview", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);

        expect(overview.cashFlowSeries).toBeDefined();
        expect(overview.cashFlowSeries.currency).toBe(overview.currency);
        expect(overview.cashFlowSeries.granularity).toBe("day");
    });

    it("generates 30 daily points for November 2026", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);

        expect(overview.cashFlowSeries.points).toHaveLength(30);
        expect(overview.cashFlowSeries.range).toEqual(overview.range);
    });

    it("matches total income with the cash flow summary", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);
        const totalIncome = overview.cashFlowSeries.points.reduce((total, point) => total + point.incomeMinor, 0);

        expect(totalIncome).toBe(overview.cashFlow.incomeMinor);
        expect(totalIncome).toBe(540000);
    });

    it("matches total expenses with the cash flow summary", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);
        const totalExpenses = overview.cashFlowSeries.points.reduce((total, point) => total + point.expenseMinor, 0);

        expect(totalExpenses).toBe(overview.cashFlow.expenseMinor);
        expect(totalExpenses).toBe(238000);
    });

    it("matches net cash flow with the cash flow summary", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);
        const totalNetCashFlow = overview.cashFlowSeries.points.reduce((total, point) => total + point.netCashFlowMinor, 0);

        expect(totalNetCashFlow).toBe(overview.cashFlow.netCashFlowMinor);
        expect(totalNetCashFlow).toBe(302000);
    });

    it("preserves transaction counts across the series", () => {
        const overview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);

        const totals = overview.cashFlowSeries.points.reduce(
            (result, point) => ({
                incomeCount: result.incomeCount + point.incomeCount,
                expenseCount: result.expenseCount + point.expenseCount,
                transferCount: result.transferCount + point.transferCount,
                transactionCount: result.transactionCount + point.transactionCount,
            }),
            {
                incomeCount: 0,
                expenseCount: 0,
                transferCount: 0,
                transactionCount: 0,
            }
        );

        expect(totals).toEqual({
            incomeCount: overview.cashFlow.incomeCount,
            expenseCount: overview.cashFlow.expenseCount,
            transferCount: overview.cashFlow.transferCount,
            transactionCount: overview.cashFlow.transactionCount,
        });
        expect(totals.transactionCount).toBe(25);
        expect(totals.transferCount).toBe(3);
    });

    it("generates an empty-activity point for today", () => {
        const overview = getFinancialOverview(demoDataset, { type: "today" }, referenceDate);

        expect(overview.cashFlowSeries.points).toHaveLength(1);

        expect(overview.cashFlowSeries.points[0]).toMatchObject({
            startDate: referenceDate,
            endDate: referenceDate,
            incomeMinor: 0,
            expenseMinor: 0,
            netCashFlowMinor: 0,
            transactionCount: 0,
        });
        expect(overview.totalBalanceMinor).toBe(1167000);
    });

    it("generates seven daily points for this week", () => {
        const overview = getFinancialOverview(demoDataset, { type: "week" }, referenceDate);

        expect(overview.cashFlowSeries.points).toHaveLength(7);
        expect(overview.cashFlowSeries.range).toEqual(overview.range);
        expect(overview.cashFlowSeries.points.every((point) => point.transactionCount === 0)).toBe(true);
    });

    it("uses monthly granularity for all-time reporting", () => {
        const overview = getFinancialOverview(demoDataset, { type: "all" }, referenceDate);

        expect(overview.cashFlowSeries.granularity).toBe("month");
        expect(overview.cashFlowSeries.points).toHaveLength(1);
        expect(overview.cashFlowSeries.points[0]).toMatchObject({
            incomeMinor: 540000,
            expenseMinor: 238000,
            netCashFlowMinor: 302000,
            transactionCount: 25,
        });
    });

    it("keeps account balances independent of chart granularity", () => {
        const monthlyOverview = getFinancialOverview(demoDataset, { type: "month" }, referenceDate);
        const allTimeOverview = getFinancialOverview(demoDataset, { type: "all" }, referenceDate);

        expect(monthlyOverview.cashFlowSeries.granularity).toBe("day");
        expect(allTimeOverview.cashFlowSeries.granularity).toBe("month");
        expect(monthlyOverview.totalBalanceMinor).toBe(allTimeOverview.totalBalanceMinor);
        expect(monthlyOverview.accounts).toEqual(allTimeOverview.accounts);
    });
});
