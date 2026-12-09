import type { CurrencyCode } from "./money";
import type { DateRange } from "./date";
import type { Account } from "./account";
import type { AccountBalance } from "./balance";
import type { CashFlowSummary } from "./cashFlow";
import type { CashFlowSeries } from "./cashFlowSeries";
import type { ExpenseAnalyticsSummary } from "./expenseAnalytics";

export type AccountOverview = {
    account: Account;
    balance: AccountBalance;
};

export type FinancialOverview = {
    currency: CurrencyCode;
    asOfDate: string;
    range: DateRange | null;
    totalBalanceMinor: number;
    accounts: AccountOverview[];
    cashFlow: CashFlowSummary;
    cashFlowSeries: CashFlowSeries;
    expenseAnalytics: ExpenseAnalyticsSummary;
};