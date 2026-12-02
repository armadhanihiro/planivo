import type { Account } from "../types/account";

const CREATED_AT = "2026-11-01T00:00:00Z";

export const mockAccounts: readonly Account[] = [
    {
        id: "account-everyday",
        name: "Everyday Account",
        type: "bank",
        currency: "AUD",
        openingBalanceMinor: 250000,
        openingBalanceDate: "2026-11-01",
        isArchived: false,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
    },
    {
        id: "account-savings",
        name: "Savings Account",
        type: "savings",
        currency: "AUD",
        openingBalanceMinor: 600000,
        openingBalanceDate: "2026-11-01",
        isArchived: false,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
    },
    {
        id: "account-cash",
        name: "Cash Wallet",
        type: "cash",
        currency: "AUD",
        openingBalanceMinor: 15000,
        openingBalanceDate: "2026-11-01",
        isArchived: false,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
    },
];