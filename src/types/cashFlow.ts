import type { CurrencyCode } from "./money";
import type { DateRange } from "./date";

export type CashFlowStatus =
    | "positive"
    | "negative"
    | "neutral";

export type CashFlowSummary = {
    currency: CurrencyCode;
    incomeMinor: number;
    expenseMinor: number;
    netCashFlowMinor: number;
    transferMinor: number;
    incomeCount: number;
    expenseCount: number;
    transferCount: number;
    transactionCount: number;
    averageIncomeMinor: number;
    averageExpenseMinor: number;
    cashFlowRate: number | null;
    status: CashFlowStatus;
};

export type CashFlowReport = {
    range: DateRange | null;
    summary: CashFlowSummary;
};