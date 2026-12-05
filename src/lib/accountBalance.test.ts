import { describe, expect, it } from "vitest";

import { mockAccounts } from "../data/mockAccounts";
import { mockTransactions } from "../data/mockTransactions";

import type { Account } from "../types/account";
import type { ExpenseTransaction, TransferTransaction } from "../types/transaction";

import {
    calculateAccountBalance,
    calculateAccountBalances,
    calculateTotalBalance,
    getAccountTransactionHistory,
} from "./accountBalance";

const AS_OF_DATE = "2026-11-30";
const everyday = mockAccounts.find((account) => account.id === "account-everyday")!;
const savings = mockAccounts.find((account) => account.id === "account-savings")!;
const cash = mockAccounts.find((account) => account.id === "account-cash")!;

const expense: ExpenseTransaction = {
    id: "test-expense",
    type: "expense",
    accountId: everyday.id,
    categoryId: "expense-groceries",
    amountMinor: 10000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test expense",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

const transfer: TransferTransaction = {
    id: "test-transfer",
    type: "transfer",
    fromAccountId: everyday.id,
    toAccountId: savings.id,
    amountMinor: 50000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test transfer",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

describe("calculateAccountBalance", () => {
    it("returns opening balance without transactions", () => {
        const result = calculateAccountBalance(everyday, [], AS_OF_DATE);

        expect(result.balanceMinor).toBe(250000);
        expect(result.netMovementMinor).toBe(0);
    });

    it("calculates the everyday account balance", () => {
        const result = calculateAccountBalance(everyday, mockTransactions, AS_OF_DATE);

        expect(result.balanceMinor).toBe(453000);
        expect(result.incomeMinor).toBe(540000);
        expect(result.expenseMinor).toBe(232000);
        expect(result.outgoingTransferMinor).toBe(105000);
        expect(result.incomingTransferMinor).toBe(0);
        expect(result.netMovementMinor).toBe(203000);
    });

    it("calculates the savings account balance", () => {
        const result = calculateAccountBalance(savings, mockTransactions, AS_OF_DATE);

        expect(result.balanceMinor).toBe(700000);
        expect(result.incomingTransferMinor).toBe(100000);
    });

    it("calculates the cash wallet balance", () => {
        const result = calculateAccountBalance(cash, mockTransactions, AS_OF_DATE);

        expect(result.balanceMinor).toBe(14000);
        expect(result.expenseMinor).toBe(6000);
        expect(result.incomingTransferMinor).toBe(5000);
    });

    it("calculates historical balances", () => {
        const result = calculateAccountBalance(everyday, mockTransactions, "2026-11-06");
        expect(result.balanceMinor).toBe(412500);
    });

    it("includes transactions on the balance date", () => {
        const result = calculateAccountBalance(everyday, [expense], expense.date);
        expect(result.balanceMinor).toBe(240000);
    });

    it("excludes transactions after the balance date", () => {
        const result = calculateAccountBalance(everyday, [expense], "2026-11-14");
        expect(result.balanceMinor).toBe(250000);
    });

    it("ignores unrelated transactions", () => {
        const result = calculateAccountBalance(savings, [expense], AS_OF_DATE);
        expect(result.balanceMinor).toBe(600000);
    });

    it("supports negative balances", () => {
        const result = calculateAccountBalance(everyday, [{...expense, amountMinor: 300000}], AS_OF_DATE);
        expect(result.balanceMinor).toBe(-50000);
    });

    it("supports negative opening balances", () => {
        const result = calculateAccountBalance({...everyday, openingBalanceMinor: -10000}, [], AS_OF_DATE);
        expect(result.balanceMinor).toBe(-10000);
    });

    it("rejects invalid balance dates", () => {
        expect(() => calculateAccountBalance(everyday, [], "invalid")).toThrow();
    });

    it("rejects dates before opening balance", () => {
        expect(() => calculateAccountBalance(everyday, [], "2026-10-31")).toThrow();
    });

    it("rejects invalid opening balances", () => {
        expect(() => calculateAccountBalance({...everyday, openingBalanceMinor: 1.5}, [], AS_OF_DATE)).toThrow();
    });

    it("rejects invalid transaction amounts", () => {
        expect(() => calculateAccountBalance(everyday, [{...expense, amountMinor: -100,}], AS_OF_DATE)).toThrow();
    });

    it("rejects invalid transaction dates", () => {
        expect(() => calculateAccountBalance(everyday, [{...expense, date: "invalid"}], AS_OF_DATE)).toThrow();
    });

    it("rejects transactions before opening balance", () => {
        expect(() => calculateAccountBalance(everyday, [{...expense, date: "2026-10-31"}], AS_OF_DATE)).toThrow();
    });

    it("rejects duplicate transactions", () => {
        expect(() => calculateAccountBalance(everyday, [expense, expense], AS_OF_DATE)).toThrow();
    });

    it("rejects self-transfers", () => {
        expect(() => calculateAccountBalance(everyday, [{...transfer, toAccountId: everyday.id}], AS_OF_DATE)).toThrow();
    });

    it("rejects integer overflow", () => {
        expect(() => calculateAccountBalance({...savings, openingBalanceMinor: Number.MAX_SAFE_INTEGER}, [transfer], AS_OF_DATE)).toThrow();
    });
});

describe("calculateAccountBalances", () => {
    it("calculates all three account balances", () => {
        const result = calculateAccountBalances(mockAccounts, mockTransactions, { asOfDate: AS_OF_DATE });
        expect(result).toHaveLength(3);
    });

    const archivedAccounts: Account[] = mockAccounts.map((account) => ({...account, isArchived: account.id === savings.id,}));

    it("includes archived accounts by default", () => {
        const result = calculateAccountBalances(archivedAccounts, mockTransactions, { asOfDate: AS_OF_DATE });
        expect(result).toHaveLength(3);
    });

    it("excludes archived accounts when requested", () => {
        const result = calculateAccountBalances(archivedAccounts, mockTransactions, { asOfDate: AS_OF_DATE, includeArchived: false });
        
        expect(result).toHaveLength(2);
        expect(result.some((balance) => balance.accountId === savings.id)).toBe(false);
    });

    it("excludes accounts not yet opened", () => {
        const futureAccount: Account = {...everyday, id: "future-account", openingBalanceDate: "2026-12-01"};
        const result = calculateAccountBalances([...mockAccounts, futureAccount], mockTransactions, { asOfDate: AS_OF_DATE });

        expect(result).toHaveLength(3);
    });

    it("rejects duplicate account IDs", () => {
        expect(() => calculateAccountBalances([everyday, everyday], [], { asOfDate: AS_OF_DATE })).toThrow();
    });

    it("handles empty account lists", () => {
        expect(calculateAccountBalances([], [], { asOfDate: AS_OF_DATE })).toEqual([]);
    });
});

describe("calculateTotalBalance", () => {
    it("calculates the total closing balance", () => {
        expect(calculateTotalBalance(mockAccounts, mockTransactions, { asOfDate: AS_OF_DATE })).toBe(1167000);
    });

    it("calculates the total opening balance", () => {
        expect(calculateTotalBalance(mockAccounts, [], { asOfDate: AS_OF_DATE })).toBe(865000);
    });

    it("preserves total balance during internal transfers", () => {
        const before = calculateTotalBalance(mockAccounts, [], { asOfDate: AS_OF_DATE });
        const after = calculateTotalBalance(mockAccounts, [transfer], { asOfDate: AS_OF_DATE });

        expect(after).toBe(before);
    });

    it("returns zero for empty account lists", () => {
        expect(calculateTotalBalance([], [], { asOfDate: AS_OF_DATE })).toBe(0);
    });
});

describe("getAccountTransactionHistory", () => {
    it("includes outgoing transfers", () => {
        const result = getAccountTransactionHistory(everyday.id, [transfer]);
        expect(result).toEqual([transfer]);
    });

    it("includes incoming transfers", () => {
        const result = getAccountTransactionHistory(savings.id, [transfer]);
        expect(result).toEqual([transfer]);
    });

    it("excludes unrelated transactions", () => {
        const result = getAccountTransactionHistory(savings.id, [expense]);
        expect(result).toEqual([]);
    });

    it("sorts history newest first", () => {
        const result = getAccountTransactionHistory(everyday.id, mockTransactions);

        expect(result[0]?.date).toBe("2026-11-26");
        expect(result.at(-1)?.date).toBe("2026-11-02");
    });

    it("does not mutate original transactions", () => {
        const original = [...mockTransactions];
        getAccountTransactionHistory(everyday.id, mockTransactions);

        expect(mockTransactions).toEqual(original);
    });
});