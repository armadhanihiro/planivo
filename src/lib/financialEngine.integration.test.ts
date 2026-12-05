import { describe, expect, it } from "vitest";

import { mockAccounts } from "../data/mockAccounts";
import { mockTransactions } from "../data/mockTransactions";
import { defaultCategories } from "../data/defaultCategories";

import type { FinancialDataset } from "../types/dataset";

import type { IncomeTransaction, ExpenseTransaction, TransferTransaction } from "../types/transaction";

import { assertValidFinancialDataset } from "./datasetValidation";
import { calculateAccountBalances, calculateTotalBalance } from "./accountBalance";
import { calculateCashFlow, calculateCashFlowByPeriod } from "./cashFlow";
import { calculateExpenseAnalytics, calculateExpenseAnalyticsByPeriod } from "./expenseAnalytics";
import { filterTransactionsByDateRange } from "./transactions";
import { sumMoney, addMoney } from "./money";

const AS_OF_DATE = "2026-11-30";

const dataset: FinancialDataset = {
    accounts: mockAccounts,
    categories: defaultCategories,
    transactions: mockTransactions,
};

const income: IncomeTransaction = {
    id: "integration-income",
    type: "income",
    accountId: "account-everyday",
    categoryId: "income-salary",
    amountMinor: 50000,
    currency: "AUD",
    date: AS_OF_DATE,
    description: "Additional income",
    createdAt: `${AS_OF_DATE}T12:00:00Z`,
    updatedAt: `${AS_OF_DATE}T12:00:00Z`,
};

const expense: ExpenseTransaction = {
    ...income,
    id: "integration-expense",
    type: "expense",
    categoryId: "expense-dining",
    amountMinor: 10000,
    description: "Additional expense",
};

const transfer: TransferTransaction = {
    id: "integration-transfer",
    type: "transfer",
    fromAccountId: "account-everyday",
    toAccountId: "account-savings",
    amountMinor: 50000,
    currency: "AUD",
    date: AS_OF_DATE,
    description: "Savings allocation",
    createdAt: `${AS_OF_DATE}T12:00:00Z`,
    updatedAt: `${AS_OF_DATE}T12:00:00Z`,
};

// Test helper: calculate a consistent financial snapshot.
function calculateSnapshot(data: FinancialDataset, asOfDate: string = AS_OF_DATE) {
    assertValidFinancialDataset(data, {referenceDate: AS_OF_DATE});
    const transactions = data.transactions.filter((transaction) => transaction.date <= asOfDate);
    const balanceMinor = calculateTotalBalance(data.accounts, transactions, { asOfDate });
    const openingBalanceMinor = calculateTotalBalance(data.accounts, [], { asOfDate });
    const cashFlow = calculateCashFlow(transactions);
    const analytics = calculateExpenseAnalytics(transactions, data.categories);
    const accountBalances = calculateAccountBalances(data.accounts, transactions, { asOfDate });

    return {
        balanceMinor,
        openingBalanceMinor,
        cashFlow,
        analytics,
        accountBalances,
    };
}

function expectReconciled(snapshot: ReturnType<typeof calculateSnapshot>): void {
    expect(snapshot.balanceMinor).toBe(addMoney(snapshot.openingBalanceMinor, snapshot.cashFlow.netCashFlowMinor));
    expect(snapshot.analytics.totalExpenseMinor).toBe(snapshot.cashFlow.expenseMinor);
    expect(sumMoney(snapshot.analytics.categoryBreakdown.map((item) => item.amountMinor))).toBe(snapshot.cashFlow.expenseMinor);
    expect(sumMoney(snapshot.analytics.classificationBreakdown.map((item) => item.amountMinor))).toBe(snapshot.cashFlow.expenseMinor);
    expect(sumMoney(snapshot.analytics.dailyTrend.map((item) => item.amountMinor))).toBe(snapshot.cashFlow.expenseMinor);
    expect(sumMoney(snapshot.accountBalances.map((item) => item.balanceMinor))).toBe(snapshot.balanceMinor);
}

describe("baseline financial reconciliation", () => {
    it("reconciles all engines for the mock dataset", () => {
        const snapshot = calculateSnapshot(dataset);

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.openingBalanceMinor).toBe(865000);
        expect(snapshot.cashFlow.incomeMinor).toBe(540000);
        expect(snapshot.cashFlow.expenseMinor).toBe(238000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(302000);
        expectReconciled(snapshot);
    });

    it("reconciles an empty transaction history", () => {
        const snapshot = calculateSnapshot({...dataset, transactions: []});

        expect(snapshot.balanceMinor).toBe(865000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(0);
        expectReconciled(snapshot);
    });

    it("reconciles a completely empty dataset", () => {
        const snapshot = calculateSnapshot({accounts: [], categories: [], transactions: []});

        expect(snapshot.balanceMinor).toBe(0);
        expectReconciled(snapshot);
    });
});

describe("transaction lifecycle", () => {
    it("reconciles after adding income", () => {
        const snapshot = calculateSnapshot({...dataset, transactions: [...mockTransactions, income]});

        expect(snapshot.balanceMinor).toBe(1217000);
        expect(snapshot.cashFlow.incomeMinor).toBe(590000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(352000);
        expectReconciled(snapshot);
    });

    it("reconciles after adding an expense", () => {
        const snapshot = calculateSnapshot({...dataset, transactions: [...mockTransactions, expense]});

        expect(snapshot.balanceMinor).toBe(1157000);
        expect(snapshot.cashFlow.expenseMinor).toBe(248000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(292000);
        expectReconciled(snapshot);
    });

    it("reconciles after modifying an expense", () => {
        const transactions = mockTransactions.map((transaction) =>
            transaction.id === "txn-007"? { ...transaction, amountMinor: 12000 } : transaction
        );
        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.cashFlow.expenseMinor).toBe(240500);
        expect(snapshot.balanceMinor).toBe(1164500);
        expectReconciled(snapshot);
    });

    it("reconciles after deleting an expense", () => {
        const transactions = mockTransactions.filter((transaction) => transaction.id !== "txn-007");
        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.cashFlow.expenseMinor).toBe(228500);
        expect(snapshot.balanceMinor).toBe(1176500);
        expectReconciled(snapshot);
    });

    it("reconciles after deleting income", () => {
        const transactions = mockTransactions.filter((transaction) => transaction.id !== "txn-001");
        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.cashFlow.incomeMinor).toBe(300000);
        expect(snapshot.balanceMinor).toBe(927000);
        expectReconciled(snapshot);
    });
});

describe("transfer invariants", () => {
    it("preserves total balance after adding a transfer", () => {
        const snapshot = calculateSnapshot({...dataset, transactions: [...mockTransactions, transfer]});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(302000);
        expect(snapshot.accountBalances.find((item) => item.accountId === "account-everyday")?.balanceMinor).toBe(403000);
        expect(snapshot.accountBalances.find((item) => item.accountId === "account-savings")?.balanceMinor).toBe(750000);
        expectReconciled(snapshot);
    });

    it("preserves total balance after deleting a transfer", () => {
        const transactions = mockTransactions.filter((transaction) => transaction.id !== "txn-023");
        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.cashFlow.transferMinor).toBe(55000);
        expectReconciled(snapshot);
    });

    it("preserves total balance after modifying a transfer", () => {
        const transactions = mockTransactions.map((transaction) =>
            transaction.id === "txn-023" ? {...transaction, amountMinor: 80000} : transaction
        );

        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.cashFlow.transferMinor).toBe(135000);
        expectReconciled(snapshot);
    });

    it("preserves total balance during repeated transfers", () => {
        const transfers: TransferTransaction[] = Array.from(
            { length: 100 },
            (_, index) => ({
                ...transfer,
                id: `repeated-transfer-${index}`,
                amountMinor: 100,
                fromAccountId: index % 2 === 0 ? "account-everyday" : "account-savings",
                toAccountId: index % 2 === 0 ? "account-savings" : "account-everyday",
            })
        );

        const snapshot = calculateSnapshot({...dataset, transactions: [...mockTransactions, ...transfers]});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.cashFlow.transferCount).toBe(103);
        expect(snapshot.cashFlow.transferMinor).toBe(115000);
        expectReconciled(snapshot);
    });
});

describe("category and account lifecycle", () => {
    it("preserves totals when an expense is recategorized", () => {
        const transactions = mockTransactions.map((transaction) =>
            transaction.id === "txn-007" && transaction.type === "expense" ? {...transaction, categoryId: "expense-dining"} : transaction
        );

        const snapshot = calculateSnapshot({...dataset, transactions});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.cashFlow.expenseMinor).toBe(238000);
        expect(snapshot.analytics.classificationBreakdown.find((item) => item.classification === "needs")?.amountMinor).toBe(183000);
        expect(snapshot.analytics.classificationBreakdown.find((item) => item.classification === "wants")?.amountMinor).toBe(43000);
        expectReconciled(snapshot);
    });

    it("preserves historical totals after archiving categories", () => {
        const categories = defaultCategories.map((category) => ({...category, isArchived: true}));
        const snapshot = calculateSnapshot({...dataset, categories});

        expect(snapshot.balanceMinor).toBe(1167000);
        expect(snapshot.analytics.totalExpenseMinor).toBe(238000);
        expectReconciled(snapshot);
    });

    it("preserves total balance after archiving an account", () => {
        const accounts = mockAccounts.map((account) => ({...account, isArchived: account.id === "account-savings"}));
        const snapshot = calculateSnapshot({...dataset, accounts});

        expect(snapshot.balanceMinor).toBe(1167000);
        expectReconciled(snapshot);
    });

    it("includes the opening balance of a new account", () => {
        const snapshot = calculateSnapshot({
            ...dataset,
            accounts: [
                ...mockAccounts,
                {
                    ...mockAccounts[0]!,
                    id: "new-account",
                    name: "New Account",
                    openingBalanceMinor: 100000,
                    openingBalanceDate: "2026-11-20",
                },
            ],
        });

        expect(snapshot.balanceMinor).toBe(1267000);
        expect(snapshot.openingBalanceMinor).toBe(965000);
        expect(snapshot.cashFlow.netCashFlowMinor).toBe(302000);
        expectReconciled(snapshot);
    });
});

describe("historical and period reconciliation", () => {
    it.each([
        "2026-11-01",
        "2026-11-06",
        "2026-11-15",
        "2026-11-21",
        "2026-11-30",
    ])("reconciles historical balances on %s", (date) => {
        const snapshot = calculateSnapshot(dataset, date);
        expectReconciled(snapshot);
    });

    it("reconciles monthly analytics with monthly cash flow", () => {
        const cashFlow = calculateCashFlowByPeriod(mockTransactions, { type: "month" }, AS_OF_DATE);
        const analytics = calculateExpenseAnalyticsByPeriod(mockTransactions, defaultCategories, { type: "month" }, AS_OF_DATE);

        expect(cashFlow.range).toEqual(analytics.range);
        expect(cashFlow.summary.expenseMinor).toBe(analytics.summary.totalExpenseMinor);
    });

    it("reconciles a custom date range with balance changes", () => {
        const transactions = filterTransactionsByDateRange(mockTransactions, {startDate: "2026-11-06", endDate: "2026-11-07"});
        const before = calculateTotalBalance(mockAccounts, mockTransactions, { asOfDate: "2026-11-05" });
        const after = calculateTotalBalance(mockAccounts, mockTransactions, { asOfDate: "2026-11-07" });
        const cashFlow = calculateCashFlow(transactions);

        expect(after - before).toBe(233500);
        expect(after - before).toBe(cashFlow.netCashFlowMinor);
    });
});

describe("invalid dataset protection", () => {
    it("rejects orphan transactions before calculation", () => {
        expect(() => calculateSnapshot({...dataset, accounts: []})).toThrow("Invalid financial dataset");
    });

    it("rejects duplicate transactions before calculation", () => {
        expect(() => calculateSnapshot({...dataset, transactions: [...mockTransactions, mockTransactions[0]!]})).toThrow("Invalid financial dataset");
    });

    it("rejects broken transfers before calculation", () => {
        expect(() => calculateSnapshot({
                ...dataset,
                transactions: [
                    ...mockTransactions,
                    {
                        ...transfer,
                        toAccountId: "missing-account",
                    },
                ],
            })
        ).toThrow("Invalid financial dataset");
    });
});