import type { CurrencyCode } from "./money";

export type TransactionType =
    | "income"
    | "expense"
    | "transfer";

type BaseTransaction = {
    id: string;
    amountMinor: number;
    currency: CurrencyCode;
    date: string;
    description: string;
    notes?: string;
    createdAt: string;
    updatedAt: string;
};

export type IncomeTransaction = BaseTransaction & {
    type: "income";
    accountId: string;
    categoryId: string;
};

export type ExpenseTransaction = BaseTransaction & {
    type: "expense";
    accountId: string;
    categoryId: string;
};

export type TransferTransaction = BaseTransaction & {
    type: "transfer";
    fromAccountId: string;
    toAccountId: string;
};

export type Transaction =
    | IncomeTransaction
    | ExpenseTransaction
    | TransferTransaction;