import type { Transaction } from "../types/transaction";

import type {
    DateRange,
    PeriodSelection,
} from "../types/date";

import {
    isValidDateString,
    isValidDateRange,
    resolvePeriodRange,
} from "./date";

export function filterTransactionsByDateRange(transactions: readonly Transaction[], range: DateRange): Transaction[] {
    if (!isValidDateRange(range)) {
        throw new Error("Invalid date range.");
    }

    return transactions.filter((transaction) => {
        if (!isValidDateString(transaction.date)) {
            throw new Error(`Invalid transaction date: ${transaction.id}`);
        }

        return (transaction.date >= range.startDate && transaction.date <= range.endDate);
    });
}

export function filterTransactionsByPeriod(transactions: readonly Transaction[], period: PeriodSelection, referenceDate?: string): Transaction[] {
    const range = resolvePeriodRange(period, referenceDate);

    if (range === null) {
        for (const transaction of transactions) {
            if (!isValidDateString(transaction.date)) {
                throw new Error(`Invalid transaction date: ${transaction.id}`);
            }
        }

        return [...transactions];
    }

    return filterTransactionsByDateRange(transactions, range);
}

export function sortTransactionsByDate(transactions: readonly Transaction[], direction: "asc" | "desc" = "desc"): Transaction[] {
    for (const transaction of transactions) {
        if (!isValidDateString(transaction.date)) {
            throw new Error(`Invalid transaction date: ${transaction.id}`);
        }
    }

    return [...transactions].sort((first, second) => {
        const comparison = first.date.localeCompare(second.date);
        return direction === "asc" ? comparison : -comparison;
    });
}