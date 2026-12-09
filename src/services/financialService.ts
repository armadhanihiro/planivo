import type { FinancialDataset } from "../types/dataset";
import type { PeriodSelection } from "../types/date";
import type { FinancialOverview, AccountOverview } from "../types/financialOverview";

import { assertValidFinancialDataset } from "../lib/datasetValidation";
import { calculateAccountBalances } from "../lib/accountBalance";
import { calculateCashFlowByPeriod } from "../lib/cashFlow";
import { calculateCashFlowSeriesByPeriod } from "../lib/cashFlowSeries";
import { calculateExpenseAnalytics } from "../lib/expenseAnalytics";
import { filterTransactionsByDateRange } from "../lib/transactions";
import { getTodayDate, isValidDateString } from "../lib/date";
import { DEFAULT_CURRENCY, sumMoney } from "../lib/money";

export function getFinancialOverview(dataset: FinancialDataset, period: PeriodSelection, referenceDate: string = getTodayDate()): FinancialOverview {
    if (!isValidDateString(referenceDate)) {
        throw new Error("Invalid reference date.");
    }

    assertValidFinancialDataset(dataset, {referenceDate});

    // Account balances as of the reference date.
    const accountBalances = calculateAccountBalances(
        dataset.accounts,
        dataset.transactions,
        {
            asOfDate: referenceDate,
            includeArchived: true,
        }
    );

    const accountIndex = new Map(dataset.accounts.map((account) => [account.id, account]));
    const accounts: AccountOverview[] = accountBalances.map((balance) => {
        const account = accountIndex.get(balance.accountId);

        if (!account) {
            throw new Error(`Account not found: ${balance.accountId}`);
        }

        return {
            account,
            balance,
        };
    });

    const totalBalanceMinor = sumMoney(accountBalances.map((balance) => balance.balanceMinor));

    // Cash flow summary for the selected period.
    const cashFlowReport = calculateCashFlowByPeriod(dataset.transactions, period, referenceDate);

    // Time-series data for the selected period.
    const cashFlowSeries = calculateCashFlowSeriesByPeriod(dataset.transactions, period, referenceDate);

    // Transactions belonging to the selected period.
    const periodTransactions = cashFlowReport.range === null ? dataset.transactions : filterTransactionsByDateRange(dataset.transactions, cashFlowReport.range);
    const expenseAnalytics = calculateExpenseAnalytics(periodTransactions, dataset.categories);

    return {
        currency: DEFAULT_CURRENCY,
        asOfDate: referenceDate,
        range: cashFlowReport.range,
        totalBalanceMinor,
        accounts,
        cashFlow: cashFlowReport.summary,
        cashFlowSeries,
        expenseAnalytics,
    };
}
