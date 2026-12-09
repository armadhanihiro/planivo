import type { Transaction } from "../types/transaction";
import type { CurrencyCode } from "../types/money";
import type { DateRange, PeriodSelection } from "../types/date";
import type { CashFlowGranularity, CashFlowSeries, CashFlowSeriesPoint } from "../types/cashFlowSeries";

import { addDays, getTodayDate, getWeekRange, getMonthRange, isValidDateRange, resolvePeriodRange } from "./date";
import { DEFAULT_CURRENCY, addMoney, subtractMoney } from "./money";
import { calculateCashFlow } from "./cashFlow";
import { filterTransactionsByDateRange } from "./transactions";

const MAX_SERIES_POINTS = 10_000;

type CashFlowSeriesOptions = {
    range?: DateRange | null;
    granularity?: CashFlowGranularity;
    currency?: CurrencyCode;
};

function getEarlierDate(first: string, second: string): string {
    return first < second ? first : second;
}

function getTransactionDateRange(transactions: readonly Transaction[]): DateRange | null {
    if (transactions.length === 0) {
        return null;
    }

    let startDate = transactions[0].date;
    let endDate = transactions[0].date;

    for (const transaction of transactions) {
        if (transaction.date < startDate) {
            startDate = transaction.date;
        }

        if (transaction.date > endDate) {
            endDate = transaction.date;
        }
    }

    return {
        startDate,
        endDate,
    };
}

function getBucketEndDate(startDate: string, granularity: CashFlowGranularity): string {
    switch (granularity) {
        case "day":
            return startDate;

        case "week":
            return getWeekRange(startDate).endDate;

        case "month":
            return getMonthRange(startDate).endDate;

        default:
            throw new Error("Invalid cash flow granularity.");
    }
}

function createEmptyPoint(startDate: string, endDate: string): CashFlowSeriesPoint {
    return {
        startDate,
        endDate,
        incomeMinor: 0,
        expenseMinor: 0,
        netCashFlowMinor: 0,
        incomeCount: 0,
        expenseCount: 0,
        transferCount: 0,
        transactionCount: 0,
    };
}

function createSeriesPoints(range: DateRange, granularity: CashFlowGranularity): CashFlowSeriesPoint[] {
    const points: CashFlowSeriesPoint[] = [];
    let cursor = range.startDate;

    while (cursor <= range.endDate) {
        if (points.length >= MAX_SERIES_POINTS) {
            throw new Error("Cash flow series exceeds the maximum number of points.");
        }

        const bucketEndDate = getEarlierDate(getBucketEndDate(cursor, granularity), range.endDate);
        points.push(createEmptyPoint(cursor, bucketEndDate));

        if (bucketEndDate === range.endDate) {
            break;
        }

        cursor = addDays(bucketEndDate, 1);
    }

    return points;
}

function findPointIndex(points: readonly CashFlowSeriesPoint[], date: string): number {
    let left = 0;
    let right = points.length - 1;

    while (left <= right) {
        const middle = Math.floor((left + right) / 2);
        const point = points[middle];

        if (date < point.startDate) {
            right = middle - 1;
        } else if (date > point.endDate) {
            left = middle + 1;
        } else {
            return middle;
        }
    }

    return -1;
}

function applyTransactionToPoint(point: CashFlowSeriesPoint, transaction: Transaction): void {
    switch (transaction.type) {
        case "income":
            point.incomeMinor = addMoney(point.incomeMinor, transaction.amountMinor);
            point.incomeCount += 1;
            break;

        case "expense":
            point.expenseMinor = addMoney(point.expenseMinor, transaction.amountMinor);
            point.expenseCount += 1;
            break;

        case "transfer":
            point.transferCount += 1;
            break;
    }

    point.transactionCount += 1;
}

export function calculateCashFlowSeries(transactions: readonly Transaction[], options: CashFlowSeriesOptions = {}): CashFlowSeries {
    const { range = null, granularity = "day", currency = DEFAULT_CURRENCY } = options;

    if (granularity !== "day" && granularity !== "week" && granularity !== "month") {
        throw new Error("Invalid cash flow granularity.");
    }

    if (range !== null && !isValidDateRange(range)) {
        throw new Error("Invalid cash flow series date range.");
    }

    // Reuse existing financial validation.
    calculateCashFlow(transactions, currency);

    const effectiveRange = range ?? getTransactionDateRange(transactions);

    if (effectiveRange === null) {
        return {
            currency,
            granularity,
            range: null,
            points: [],
        };
    }

    const periodTransactions = filterTransactionsByDateRange(transactions, effectiveRange);
    const points = createSeriesPoints(effectiveRange, granularity);

    for (const transaction of periodTransactions) {
        const pointIndex = findPointIndex(points, transaction.date);

        if (pointIndex === -1) {
            throw new Error(`No cash flow bucket found for transaction: ${transaction.id}`);
        }

        applyTransactionToPoint(points[pointIndex], transaction);
    }

    for (const point of points) {
        point.netCashFlowMinor = subtractMoney(point.incomeMinor, point.expenseMinor);
    }

    return {
        currency,
        granularity,
        range: effectiveRange,
        points,
    };
}

export function resolveCashFlowGranularity(period: PeriodSelection): CashFlowGranularity {
    switch (period.type) {
        case "today":
        case "week":
        case "month":
            return "day";

        case "year":
        case "all":
            return "month";

        case "custom": {
            if (!isValidDateRange(period.range)) {
                throw new Error("Invalid custom date range.");
            }

            const start = Date.parse(`${period.range.startDate}T00:00:00Z`);
            const end = Date.parse(`${period.range.endDate}T00:00:00Z`);
            const durationDays = (end - start) / 86_400_000 + 1;

            if (durationDays <= 31) {
                return "day";
            }

            if (durationDays <= 180) {
                return "week";
            }

            return "month";
        }

        default:
            throw new Error("Unsupported reporting period.");
    }
}

export function calculateCashFlowSeriesByPeriod(transactions: readonly Transaction[], period: PeriodSelection, referenceDate: string = getTodayDate(), currency: CurrencyCode = DEFAULT_CURRENCY): CashFlowSeries {
    const range = resolvePeriodRange(period, referenceDate);
    const granularity = resolveCashFlowGranularity(period);

    return calculateCashFlowSeries(
        transactions,
        {
            range,
            granularity,
            currency,
        }
    );
}