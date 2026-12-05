import { describe, expect, it } from "vitest";

import { mockAccounts } from "../data/mockAccounts";
import { mockTransactions } from "../data/mockTransactions";
import { defaultCategories } from "../data/defaultCategories";

import type { FinancialDataset } from "../types/dataset";
import type { CurrencyCode } from "../types/money";
import type { Transaction } from "../types/transaction";
import type { Category } from "../types/category";

import { validateFinancialDataset, assertValidFinancialDataset } from "./datasetValidation";

const OPTIONS = { referenceDate: "2026-11-30" };

const dataset: FinancialDataset = {
    accounts: mockAccounts,
    categories: defaultCategories,
    transactions: mockTransactions,
};

describe("valid financial datasets", () => {
    it("accepts the complete mock dataset", () => {
        expect(validateFinancialDataset(dataset, OPTIONS)).toEqual({isValid: true, errors: []});
    });

    it("accepts an empty dataset", () => {
        expect(validateFinancialDataset({accounts: [], categories: [], transactions: []}, OPTIONS).isValid).toBe(true);
    });

    it("accepts historical archived accounts", () => {
        const accounts = mockAccounts.map((account) => ({...account, isArchived: true}));
        expect(validateFinancialDataset({...dataset, accounts,}, OPTIONS).isValid).toBe(true);
    });

    it("accepts historical archived categories", () => {
        const categories = defaultCategories.map((category) => ({...category, isArchived: true}));
        expect(validateFinancialDataset({...dataset, categories}, OPTIONS).isValid).toBe(true);
    });

    it("does not mutate the dataset", () => {
        const original = structuredClone(dataset);
        validateFinancialDataset(dataset, OPTIONS);

        expect(dataset).toEqual(original);
    });
});

describe("account integrity", () => {
    it("rejects duplicate account IDs", () => {
        const result = validateFinancialDataset({...dataset, accounts: [...mockAccounts, mockAccounts[0]!]}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "DUPLICATE_ACCOUNT_ID"})]));
    });

    it("rejects empty account IDs", () => {
        const result = validateFinancialDataset({...dataset, accounts: [{...mockAccounts[0]!, id: " "}], transactions: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_ACCOUNT_ID"})]));
    });

    it("rejects invalid opening balances", () => {
        const result = validateFinancialDataset({...dataset, accounts: [{...mockAccounts[0]!, openingBalanceMinor: 1.5}], transactions: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_OPENING_BALANCE"})]));
    });

    it("rejects invalid opening balance dates", () => {
        const result = validateFinancialDataset({...dataset, accounts: [{...mockAccounts[0]!, openingBalanceDate: "invalid"}], transactions: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_OPENING_BALANCE_DATE"})]));
    });

    it("rejects unsupported account currencies", () => {
        const result = validateFinancialDataset({...dataset, accounts: [{...mockAccounts[0]!, currency: "USD" as CurrencyCode}], transactions: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_CURRENCY", entity: "account"})]));
    });
});

describe("category integrity", () => {
    it("rejects duplicate category IDs", () => {
        const result = validateFinancialDataset({...dataset, categories: [...defaultCategories, defaultCategories[0]!]}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "DUPLICATE_CATEGORY_ID"})]));
    });

    it("rejects empty category IDs", () => {
        const result = validateFinancialDataset({...dataset, categories: [{...defaultCategories[0]!, id: ""}], transactions: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_CATEGORY_ID"})]));
    });

    it("rejects unsupported category types", () => {
        const invalidCategory = {...defaultCategories[0]!, type: "unknown"} as unknown as Category;
        const result = validateFinancialDataset({...dataset, categories: [invalidCategory], transactions: []}, OPTIONS);

        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_CATEGORY_TYPE"})]));
    });

    it("rejects invalid expense classifications", () => {
        const invalidCategory = {...defaultCategories[0]!, type: "expense", classification: "unknown"} as unknown as Category;
        const result = validateFinancialDataset({...dataset, categories: [invalidCategory], transactions: []}, OPTIONS);

        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_CLASSIFICATION"})]));
    });
});

describe("transaction integrity", () => {
    it("rejects duplicate transaction IDs", () => {
        const result = validateFinancialDataset({...dataset, transactions: [...mockTransactions, mockTransactions[0]!]}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "DUPLICATE_ID"})]));
    });

    it("rejects orphan transactions", () => {
        const result = validateFinancialDataset({...dataset, accounts: []}, OPTIONS);

        expect(result.isValid).toBe(false);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_NOT_FOUND"})]));
    });

    it("rejects missing transaction categories", () => {
        const result = validateFinancialDataset({...dataset, categories: []}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "CATEGORY_NOT_FOUND"})]));
    });

    it("rejects missing transfer destinations", () => {
        const transfer = mockTransactions.find((item) => item.type === "transfer")!;
        const result = validateFinancialDataset({...dataset, transactions: [{...transfer, toAccountId: "missing-account"}]}, OPTIONS);

        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "ACCOUNT_NOT_FOUND", field: "toAccountId"})]));
    });

    it("rejects unsupported transaction currencies", () => {
        const result = validateFinancialDataset({...dataset, transactions: [{...mockTransactions[0]!, currency: "USD" as CurrencyCode}]}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_CURRENCY", entity: "transaction"})]));
    });

    it("rejects unsupported transaction types", () => {
        const invalidTransaction = {...mockTransactions[0]!, type: "unknown"} as unknown as Transaction;
        const result = validateFinancialDataset({...dataset, transactions: [invalidTransaction]}, OPTIONS);

        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "INVALID_TRANSACTION_TYPE"})]));
    });

    it("rejects future transactions by default", () => {
        const result = validateFinancialDataset({...dataset, transactions: [{...mockTransactions[0]!, date: "2026-12-01"}]}, OPTIONS);
        expect(result.errors).toEqual(expect.arrayContaining([expect.objectContaining({code: "FUTURE_DATE"})]));
    });

    it("supports explicitly allowed future dates", () => {
        const result = validateFinancialDataset({...dataset, transactions: [{...mockTransactions[0]!, date: "2026-12-01"}]}, {...OPTIONS, allowFutureDate: true});
        expect(result.isValid).toBe(true);
    });
});

describe("assertValidFinancialDataset", () => {
    it("does not throw for valid data", () => {
        expect(() => assertValidFinancialDataset(dataset, OPTIONS)).not.toThrow();
    });

    it("throws for invalid data", () => {
        expect(() => assertValidFinancialDataset({...dataset, accounts: []}, OPTIONS)).toThrow("Invalid financial dataset");
    });

    it("rejects invalid reference dates", () => {
        expect(() => validateFinancialDataset(dataset, {referenceDate: "invalid"})).toThrow("Invalid reference date");
    });
});