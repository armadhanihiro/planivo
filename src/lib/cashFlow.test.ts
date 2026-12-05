import { describe, expect, it } from "vitest";

import { mockTransactions } from "../data/mockTransactions";
import { mockAccounts } from "../data/mockAccounts";

import type { IncomeTransaction, ExpenseTransaction, TransferTransaction } from "../types/transaction";
import type { CurrencyCode } from "../types/money";

import { calculateCashFlow, calculateCashFlowByPeriod, getCashFlowStatus } from "./cashFlow";
import { calculateTotalBalance } from "./accountBalance";

const REFERENCE_DATE = "2026-11-30";

const income: IncomeTransaction = {
    id: "test-income",
    type: "income",
    accountId: "account-everyday",
    categoryId: "income-salary",
    amountMinor: 100000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test income",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

const expense: ExpenseTransaction = {
    ...income,
    id: "test-expense",
    type: "expense",
    categoryId: "expense-groceries",
    amountMinor: 40000,
    description: "Test expense",
};

const transfer: TransferTransaction = {
    id: "test-transfer",
    type: "transfer",
    fromAccountId: "account-everyday",
    toAccountId: "account-savings",
    amountMinor: 20000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test transfer",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

describe("getCashFlowStatus", () => {
    it("returns positive for a surplus", () => {
        expect(getCashFlowStatus(100)).toBe("positive");
    });

    it("returns negative for a deficit", () => {
        expect(getCashFlowStatus(-100)).toBe("negative");
    });

    it("returns neutral for zero cash flow", () => {
        expect(getCashFlowStatus(0)).toBe("neutral");
    });

    it.each([NaN, Infinity, 1.5])("rejects invalid cash flow: %s", (value) => {
        expect(() => getCashFlowStatus(value)).toThrow();
    });
});

describe("calculateCashFlow", () => {
    it("returns an empty summary without transactions", () => {
        expect(calculateCashFlow([])).toEqual({
            currency: "AUD",
            incomeMinor: 0,
            expenseMinor: 0,
            netCashFlowMinor: 0,
            transferMinor: 0,
            incomeCount: 0,
            expenseCount: 0,
            transferCount: 0,
            transactionCount: 0,
            averageIncomeMinor: 0,
            averageExpenseMinor: 0,
            cashFlowRate: null,
            status: "neutral",
        });
    });

    it("calculates positive cash flow", () => {
        const result = calculateCashFlow([income, expense]);

        expect(result.incomeMinor).toBe(100000);
        expect(result.expenseMinor).toBe(40000);
        expect(result.netCashFlowMinor).toBe(60000);
        expect(result.status).toBe("positive");
        expect(result.cashFlowRate).toBe(60);
    });

    it("calculates negative cash flow", () => {
        const result = calculateCashFlow([income, {...expense, amountMinor: 150000}]);

        expect(result.netCashFlowMinor).toBe(-50000);
        expect(result.status).toBe("negative");
        expect(result.cashFlowRate).toBe(-50);
    });

    it("calculates neutral cash flow", () => {
        const result = calculateCashFlow([income, {...expense, amountMinor: 100000}]);

        expect(result.netCashFlowMinor).toBe(0);
        expect(result.status).toBe("neutral");
        expect(result.cashFlowRate).toBe(0);
    });

    it("returns a 100 percent rate for income only", () => {
        const result = calculateCashFlow([income]);

        expect(result.cashFlowRate).toBe(100);
        expect(result.netCashFlowMinor).toBe(100000);
    });

    it("returns a null rate when income is zero", () => {
        const result = calculateCashFlow([expense]);

        expect(result.cashFlowRate).toBeNull();
        expect(result.netCashFlowMinor).toBe(-40000);
        expect(result.status).toBe("negative");
    });

    it("excludes internal transfers from cash flow", () => {
        const result = calculateCashFlow([income, expense, transfer]);

        expect(result.incomeMinor).toBe(100000);
        expect(result.expenseMinor).toBe(40000);
        expect(result.netCashFlowMinor).toBe(60000);
        expect(result.transferMinor).toBe(20000);
    });

    it("returns neutral cash flow for transfers only", () => {
        const result = calculateCashFlow([transfer]);

        expect(result.netCashFlowMinor).toBe(0);
        expect(result.transferMinor).toBe(20000);
        expect(result.cashFlowRate).toBeNull();
        expect(result.status).toBe("neutral");
    });

    it("counts each transaction type correctly", () => {
        const result = calculateCashFlow([income, expense, transfer]);

        expect(result.incomeCount).toBe(1);
        expect(result.expenseCount).toBe(1);
        expect(result.transferCount).toBe(1);
        expect(result.transactionCount).toBe(3);
    });

    it("calculates average transaction amounts", () => {
        const result = calculateCashFlow([
            income,
            {
                ...income,
                id: "second-income",
                amountMinor: 50000,
            },
            expense,
            {
                ...expense,
                id: "second-expense",
                amountMinor: 20000,
            },
        ]);

        expect(result.averageIncomeMinor).toBe(75000);
        expect(result.averageExpenseMinor).toBe(30000);
    });

    it("rounds average amounts to the nearest minor unit", () => {
        const result = calculateCashFlow([
            {
                ...expense,
                amountMinor: 100,
            },
            {
                ...expense,
                id: "second-expense",
                amountMinor: 101,
            },
        ]);

        expect(result.averageExpenseMinor).toBe(101);
    });

    it("calculates the full mock cash flow summary", () => {
        const result = calculateCashFlow(mockTransactions);

        expect(result.incomeMinor).toBe(540000);
        expect(result.expenseMinor).toBe(238000);
        expect(result.netCashFlowMinor).toBe(302000);
        expect(result.transferMinor).toBe(105000);
        expect(result.incomeCount).toBe(4);
        expect(result.expenseCount).toBe(18);
        expect(result.transferCount).toBe(3);
        expect(result.transactionCount).toBe(25);
        expect(result.averageIncomeMinor).toBe(135000);
        expect(result.averageExpenseMinor).toBe(13222);
        expect(result.cashFlowRate).toBeCloseTo(55.9259259, 6);
        expect(result.status).toBe("positive");
    });

    it("does not mutate the original transactions", () => {
        const original = structuredClone(mockTransactions);
        calculateCashFlow(mockTransactions);

        expect(mockTransactions).toEqual(original);
    });
});

describe("cash flow validation", () => {
    it.each([0, -100, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid amount: %s", (amountMinor) => {
        expect(() => calculateCashFlow([{...expense, amountMinor}])).toThrow();
    });

    it("rejects invalid transaction dates", () => {
        expect(() => calculateCashFlow([{...income, date: "invalid"}])).toThrow();
    });

    it("rejects empty transaction IDs", () => {
        expect(() => calculateCashFlow([{...income, id: " "}])).toThrow();
    });

    it("rejects duplicate transactions", () => {
        expect(() => calculateCashFlow([income, income])).toThrow();
    });

    it("rejects currency mismatches", () => {
        expect(() => calculateCashFlow([{...expense, currency: "USD" as CurrencyCode}])).toThrow();
    });

    it("rejects self-transfers", () => {
        expect(() => calculateCashFlow([{...transfer, toAccountId: transfer.fromAccountId}])).toThrow();
    });

    it("rejects integer overflow", () => {
        expect(() =>
            calculateCashFlow([
                {
                    ...income,
                    amountMinor:
                        Number.MAX_SAFE_INTEGER,
                },
                {
                    ...income,
                    id: "second-income",
                    amountMinor: 1,
                },
            ])
        ).toThrow();
    });
});

describe("calculateCashFlowByPeriod", () => {
    it("calculates daily cash flow", () => {
        const result = calculateCashFlowByPeriod(mockTransactions, { type: "today" }, "2026-11-06");

        expect(result.summary.incomeMinor).toBe(240000);
        expect(result.summary.expenseMinor).toBe(0);
        expect(result.summary.transactionCount).toBe(1);
    });

    it("calculates monthly cash flow", () => {
        const result = calculateCashFlowByPeriod(mockTransactions, { type: "month" }, REFERENCE_DATE);

        expect(result.range).toEqual({startDate: "2026-11-01", endDate: "2026-11-30"});
        expect(result.summary.netCashFlowMinor).toBe(302000);
    });

    it("calculates yearly cash flow", () => {
        const result = calculateCashFlowByPeriod(mockTransactions, { type: "year" }, REFERENCE_DATE);
        expect(result.summary.transactionCount).toBe(25);
    });

    it("calculates all-time cash flow", () => {
        const result = calculateCashFlowByPeriod(mockTransactions, { type: "all" }, REFERENCE_DATE);

        expect(result.range).toBeNull();
        expect(result.summary).toEqual(calculateCashFlow(mockTransactions));
    });

    it("supports custom periods", () => {
        const result = calculateCashFlowByPeriod(
            mockTransactions,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-07",
                },
            },
            REFERENCE_DATE
        );

        expect(result.summary.incomeMinor).toBe(240000);
        expect(result.summary.expenseMinor).toBe(6500);
        expect(result.summary.transferMinor).toBe(50000);
        expect(result.summary.netCashFlowMinor).toBe(233500);
        expect(result.summary.transactionCount).toBe(3);
    });

    it("returns an empty summary for periods without transactions", () => {
        const result = calculateCashFlowByPeriod(mockTransactions, { type: "month" }, "2026-12-15");
        expect(result.summary).toEqual(calculateCashFlow([]));
    });

    it("rejects invalid custom periods", () => {
        expect(() => calculateCashFlowByPeriod(
            mockTransactions,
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

    it("rejects invalid reference dates", () => {
        expect(() => calculateCashFlowByPeriod(
            mockTransactions,
            { type: "month" },
            "invalid"
        )).toThrow();
    });
});

describe("financial reconciliation", () => {
    it("reconciles closing balance with opening balance and net cash flow", () => {
        const openingBalance = calculateTotalBalance(mockAccounts, [], { asOfDate: REFERENCE_DATE });
        const closingBalance = calculateTotalBalance(mockAccounts, mockTransactions, { asOfDate: REFERENCE_DATE });
        const cashFlow = calculateCashFlow(mockTransactions);

        expect(closingBalance).toBe(openingBalance + cashFlow.netCashFlowMinor);
    });

    it("preserves net cash flow when adding an internal transfer", () => {
        const before = calculateCashFlow([income, expense]);
        const after = calculateCashFlow([income, expense, transfer]);

        expect(after.netCashFlowMinor).toBe(before.netCashFlowMinor);
        expect(after.cashFlowRate).toBe(before.cashFlowRate);
    });
});