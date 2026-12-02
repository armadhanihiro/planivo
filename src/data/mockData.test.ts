import { describe, expect, it } from "vitest";

import { mockAccounts } from "./mockAccounts";
import { mockTransactions } from "./mockTransactions";
import { defaultCategories } from "./defaultCategories";

import { isValidMinorAmount, isValidTransactionAmount } from "../lib/money";
import { getCategoryById, isCategoryCompatible } from "../lib/categories";

describe("mockAccounts", () => {
    it("provides three accounts", () => {
        expect(mockAccounts).toHaveLength(3);
    });

    it("uses unique account IDs", () => {
        const ids = mockAccounts.map((account) => account.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("uses valid opening balances", () => {
        expect(mockAccounts.every((account) => isValidMinorAmount(account.openingBalanceMinor))).toBe(true);
    });

    it("uses AUD currency", () => {
        expect(mockAccounts.every((account) => account.currency === "AUD")).toBe(true);
    });
});

describe("mockTransactions", () => {
    it("provides 25 transactions", () => {
        expect(mockTransactions).toHaveLength(25);
    });

    it("uses unique transaction IDs", () => {
        const ids = mockTransactions.map((transaction) => transaction.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("uses valid transaction amounts", () => {
        expect(mockTransactions.every((transaction) => isValidTransactionAmount(transaction.amountMinor))).toBe(true);
    });

    it("references existing accounts", () => {
        const accountIds = new Set(mockAccounts.map((account) => account.id));

        for (const transaction of mockTransactions) {
            if (transaction.type === "transfer") {
                expect(accountIds.has(transaction.fromAccountId)).toBe(true);
                expect(accountIds.has(transaction.toAccountId)).toBe(true);
            } else {
                expect(accountIds.has(transaction.accountId)).toBe(true);
            }
        }
    });

    it("references compatible categories", () => {
        for (const transaction of mockTransactions) {
            if (transaction.type === "transfer") {
                continue;
            }

            const category = getCategoryById(defaultCategories, transaction.categoryId);

            expect(category).toBeDefined();
            expect(isCategoryCompatible(category!, transaction.type)).toBe(true);
        }
    });

    it("does not transfer to the same account", () => {
        for (const transaction of mockTransactions) {
            if (transaction.type === "transfer") {
                expect(transaction.fromAccountId).not.toBe(transaction.toAccountId);
            }
        }
    });

    it("uses currencies matching referenced accounts", () => {
        for (const transaction of mockTransactions) {
            const accountIds = transaction.type === "transfer" ? [transaction.fromAccountId, transaction.toAccountId] : [transaction.accountId];

            for (const accountId of accountIds) {
                const account = mockAccounts.find((item) => item.id === accountId);
                expect(account?.currency).toBe(transaction.currency);
            }
        }
    });

    it("does not contain transactions before opening balances", () => {
        for (const transaction of mockTransactions) {
            const accountIds = transaction.type === "transfer" ? [transaction.fromAccountId, transaction.toAccountId] : [transaction.accountId];

            for (const accountId of accountIds) {
                const account = mockAccounts.find((item) => item.id === accountId);

                expect(account).toBeDefined();
                expect(transaction.date >= account!.openingBalanceDate).toBe(true);
            }
        }
    });
});