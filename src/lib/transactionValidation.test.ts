import { describe, expect, it } from "vitest";

import { mockAccounts } from "../data/mockAccounts";
import { mockTransactions } from "../data/mockTransactions";
import { defaultCategories } from "../data/defaultCategories";

import { validateTransaction, type TransactionValidationContext } from "./transactionValidation";

import type { IncomeTransaction, ExpenseTransaction, TransferTransaction } from "../types/transaction";
import type { Account } from "../types/account";
import type { Category } from "../types/category";
import type { CurrencyCode } from "../types/money";

const context: TransactionValidationContext = {
    accounts: mockAccounts,
    categories: defaultCategories,
    referenceDate: "2026-11-30",
};

const income: IncomeTransaction = {
    id: "test-income",
    type: "income",
    accountId: "account-everyday",
    categoryId: "income-salary",
    amountMinor: 240000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test salary",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

const expense: ExpenseTransaction = {
    ...income,
    id: "test-expense",
    type: "expense",
    categoryId: "expense-groceries",
    amountMinor: 12550,
    description: "Test groceries",
};

const transfer: TransferTransaction = {
    id: "test-transfer",
    type: "transfer",
    fromAccountId: "account-everyday",
    toAccountId: "account-savings",
    amountMinor: 50000,
    currency: "AUD",
    date: "2026-11-15",
    description: "Test savings transfer",
    createdAt: "2026-11-15T12:00:00Z",
    updatedAt: "2026-11-15T12:00:00Z",
};

describe("valid transactions", () => {
    it.each([income, expense, transfer])("accepts valid $type transactions", (transaction) => {
        expect(validateTransaction(transaction, context)).toEqual({isValid: true, errors: []});
    });

    it("accepts all mock transactions", () => {
        for (const transaction of mockTransactions) {
            expect(validateTransaction(transaction, context).isValid).toBe(true);
        }
    });

    it("allows expenses exceeding the opening balance", () => {
        const result = validateTransaction({...expense, amountMinor: 9999999}, context);
        expect(result.isValid).toBe(true);
    });

    it("allows an empty description", () => {
        expect(validateTransaction({...expense, description: ""}, context).isValid).toBe(true);
    });
});

describe("basic validation", () => {
    it("rejects empty transaction IDs", () => {
        const result = validateTransaction({...income, id: " "}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({ code: "INVALID_ID" })]));
    });

    it.each([0, -100, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid amount: %s", (amountMinor) => {
        const result = validateTransaction({...expense, amountMinor}, context);

        expect(result.isValid).toBe(false);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_AMOUNT"})]));
    });

    it("rejects duplicate transaction IDs", () => {
        const result = validateTransaction(income, {...context, existingTransactions: [income]});
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "DUPLICATE_ID"})]));
    });

    it("allows the existing ID in update mode", () => {
        const result = validateTransaction(income, {...context, existingTransactions: [income], mode: "update"});
        expect(result.isValid).toBe(true);
    });

    it("rejects excessively long descriptions", () => {
        const result = validateTransaction({...expense, description: "a".repeat(251)}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_DESCRIPTION"})]));
    });
});

describe("date validation", () => {
    it.each(["invalid", "2026-02-30", "2026-13-01"])("rejects invalid date: %s", (date) => {
        const result = validateTransaction({...expense, date}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_DATE"})]));
    });

    it("rejects future transactions by default", () => {
        const result = validateTransaction({...income, date: "2026-12-01"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "FUTURE_DATE"})]));
    });

    it("allows future dates when explicitly enabled", () => {
        const result = validateTransaction({...income, date: "2026-12-01"}, {...context, allowFutureDate: true});
        expect(result.isValid).toBe(true);
    });

    it("rejects transactions before opening balance", () => {
        const result = validateTransaction({...expense, date: "2026-10-31"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "BEFORE_OPENING_BALANCE"})]));
    });

    it("accepts transactions on opening balance date", () => {
        const result = validateTransaction({...expense, date: "2026-11-01"}, context);
        expect(result.isValid).toBe(true);
    });

    it("rejects invalid reference dates", () => {
        expect(() => validateTransaction(expense, {...context, referenceDate: "invalid"})).toThrow();
    });
});

describe("account validation", () => {
    const archivedAccounts: Account[] = mockAccounts.map((account) => ({
        ...account,
        isArchived: account.id === "account-everyday",
    }));

    it("rejects missing accounts", () => {
        const result = validateTransaction({...expense, accountId: "missing-account"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_NOT_FOUND"})]));
    });

    it("rejects archived accounts in create mode", () => {
        const result = validateTransaction(expense, {...context, accounts: archivedAccounts});
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_ARCHIVED"})]));
    });

    it("accepts archived accounts in historical mode", () => {
        const result = validateTransaction(expense, {...context, accounts: archivedAccounts, mode: "historical"});
        expect(result.isValid).toBe(true);
    });

    it("rejects currency mismatches", () => {
        const result = validateTransaction({...expense, currency: "USD" as CurrencyCode}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "CURRENCY_MISMATCH"})]));
    });
});

describe("category validation", () => {
    const archivedCategories: Category[] = defaultCategories.map((category) => ({
        ...category,
        isArchived: category.id === "expense-groceries",
    }));

    it("rejects missing categories", () => {
        const result = validateTransaction({...expense, categoryId: "missing-category"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "CATEGORY_NOT_FOUND"})]));
    });

    it("rejects mismatched category types", () => {
        const result = validateTransaction({...expense, categoryId: "income-salary"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "CATEGORY_TYPE_MISMATCH"})]));
    });

    it("rejects archived categories in create mode", () => {
        const result = validateTransaction(expense, {...context, categories: archivedCategories});
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "CATEGORY_ARCHIVED"})]));
    });

    it("accepts archived categories in historical mode", () => {
        const result = validateTransaction(expense, {...context, categories: archivedCategories, mode: "historical"});
        expect(result.isValid).toBe(true);
    });
});

describe("transfer validation", () => {
    it("rejects transfers to the same account", () => {
        const result = validateTransaction({...transfer, toAccountId: transfer.fromAccountId}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "SAME_ACCOUNT_TRANSFER"})]));
    });

    it("rejects missing source accounts", () => {
        const result = validateTransaction({...transfer, fromAccountId: "missing-account"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_NOT_FOUND", field: "fromAccountId"})]));
    });

    it("rejects missing destination accounts", () => {
        const result = validateTransaction({...transfer, toAccountId: "missing-account"}, context);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_NOT_FOUND", field: "toAccountId"})]));
    });

    it("rejects transfers before destination opening balance", () => {
        const accounts = mockAccounts.map((account) => ({
            ...account,
            openingBalanceDate: account.id === "account-savings" ? "2026-11-20" : account.openingBalanceDate,
        }));
        const result = validateTransaction(transfer, {...context, accounts});
    
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "BEFORE_OPENING_BALANCE"})]));
    });
});

describe("multiple validation errors", () => {
    it("collects multiple issues instead of stopping early", () => {
        const result = validateTransaction({
            ...expense,
            amountMinor: -100,
            date: "invalid",
            accountId: "missing-account",
            categoryId: "income-salary",
        }, context);

        expect(result.isValid).toBe(false);
        expect(result.errors.map((error) => error.code)).toEqual(
            expect.arrayContaining([
                "INVALID_AMOUNT",
                "INVALID_DATE",
                "ACCOUNT_NOT_FOUND",
                "CATEGORY_TYPE_MISMATCH",
            ])
        );

        expect(result.errors).toHaveLength(4);
    });
});