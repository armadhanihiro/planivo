import type { Transaction } from "../types/transaction";
import type { CurrencyCode } from "../types/money";
import type { PeriodSelection } from "../types/date";
import type { CashFlowStatus, CashFlowSummary, CashFlowReport } from "../types/cashFlow";

import { DEFAULT_CURRENCY, addMoney, subtractMoney, isValidTransactionAmount } from "./money";
import { getTodayDate, isValidDateString, resolvePeriodRange } from "./date";
import { filterTransactionsByDateRange } from "./transactions";

function assertValidCashFlowTransaction(transaction: Transaction, currency: CurrencyCode): void {
    if (!transaction.id.trim()) {
        throw new Error("Invalid transaction ID.");
    }

    if (!isValidTransactionAmount(transaction.amountMinor)) {
        throw new Error(`Invalid transaction amount: ${transaction.id}`);
    }

    if (!isValidDateString(transaction.date)) {
        throw new Error(`Invalid transaction date: ${transaction.id}`);
    }

    if (transaction.currency !== currency) {
        throw new Error(`Currency mismatch: ${transaction.id}`);
    }

    if (transaction.type === "transfer" && transaction.fromAccountId === transaction.toAccountId) {
        throw new Error(`Invalid self-transfer: ${transaction.id}`);
    }
}

function calculateAverage(totalMinor: number, count: number): number {
    if (count === 0) {
        return 0;
    }

    return Math.round(totalMinor / count);
}

export function getCashFlowStatus(netCashFlowMinor: number): CashFlowStatus {
    if (!Number.isSafeInteger(netCashFlowMinor)) {
        throw new Error("Invalid net cash flow.");
    }

    if (netCashFlowMinor > 0) {
        return "positive";
    }

    if (netCashFlowMinor < 0) {
        return "negative";
    }

    return "neutral";
}

export function calculateCashFlow(transactions: readonly Transaction[], currency: CurrencyCode = DEFAULT_CURRENCY): CashFlowSummary {
    let incomeMinor = 0;
    let expenseMinor = 0;
    let transferMinor = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let transferCount = 0;

    const seenIds = new Set<string>();

    for (const transaction of transactions) {
        assertValidCashFlowTransaction(transaction, currency);

        if (seenIds.has(transaction.id)) {
            throw new Error(`Duplicate transaction: ${transaction.id}`);
        }

        seenIds.add(transaction.id);

        switch (transaction.type) {
            case "income":
                incomeMinor = addMoney(incomeMinor, transaction.amountMinor);
                incomeCount++;
                break;

            case "expense":
                expenseMinor = addMoney(expenseMinor, transaction.amountMinor);
                expenseCount++;
                break;

            case "transfer":
                transferMinor = addMoney(transferMinor, transaction.amountMinor);
                transferCount++;
                break;
        }
    }

    const netCashFlowMinor = subtractMoney(incomeMinor, expenseMinor);
    const cashFlowRate = incomeMinor > 0 ? (netCashFlowMinor / incomeMinor) * 100 : null;

    return {
        currency,
        incomeMinor,
        expenseMinor,
        netCashFlowMinor,
        transferMinor,
        incomeCount,
        expenseCount,
        transferCount,
        transactionCount: incomeCount + expenseCount + transferCount,
        averageIncomeMinor: calculateAverage(incomeMinor, incomeCount),
        averageExpenseMinor: calculateAverage(expenseMinor, expenseCount),
        cashFlowRate,
        status: getCashFlowStatus(netCashFlowMinor),
    };
}

export function calculateCashFlowByPeriod(transactions: readonly Transaction[], period: PeriodSelection, referenceDate: string = getTodayDate(), currency: CurrencyCode = DEFAULT_CURRENCY): CashFlowReport {
    const range = resolvePeriodRange(period, referenceDate);
    const filteredTransactions = range === null ? transactions : filterTransactionsByDateRange(transactions, range);

    return {
        range,
        summary: calculateCashFlow(filteredTransactions, currency),
    };
}