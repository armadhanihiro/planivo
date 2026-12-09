import type { CurrencyCode } from "./money";
import type { DateRange } from "./date";

export type CashFlowGranularity =
    | "day"
    | "week"
    | "month";

export type CashFlowSeriesPoint = {
    startDate: string;
    endDate: string;
    incomeMinor: number;
    expenseMinor: number;
    netCashFlowMinor: number;
    incomeCount: number;
    expenseCount: number;
    transferCount: number;
    transactionCount: number;
};

export type CashFlowSeries = {
    currency: CurrencyCode;
    granularity: CashFlowGranularity;
    range: DateRange | null;
    points: CashFlowSeriesPoint[];
};