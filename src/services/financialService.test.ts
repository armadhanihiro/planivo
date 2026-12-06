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