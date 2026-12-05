import type { CurrencyCode } from "./money";

export type AccountBalance = {
    accountId: string;
    currency: CurrencyCode;
    asOfDate: string;
    openingBalanceMinor: number;
    incomeMinor: number;
    expenseMinor: number;
    incomingTransferMinor: number;
    outgoingTransferMinor: number;
    netMovementMinor: number;
    balanceMinor: number;
};

export type BalanceOptions = {
    asOfDate?: string;
    includeArchived?: boolean;
};