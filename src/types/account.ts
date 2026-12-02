import type { CurrencyCode } from "./money";

export type AccountType =
    | "cash"
    | "bank"
    | "savings"
    | "ewallet"
    | "other";

export type Account = {
    id: string;
    name: string;
    type: AccountType;
    currency: CurrencyCode;
    openingBalanceMinor: number;
    openingBalanceDate: string;
    isArchived: boolean;
    createdAt: string;
    updatedAt: string;
};