import type { CurrencyCode } from "../types/money";

import type { CashFlowGranularity, CashFlowSeriesPoint } from "../types/cashFlowSeries";
import type { DateRange } from "../types/date";

import { DEFAULT_CURRENCY, MINOR_UNIT_FACTOR, formatMoney } from "./money";
import { isValidDateString } from "./date";

const shortDateFormatter = new Intl.DateTimeFormat(
    "en-AU",
    {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
    }
);

const fullDateFormatter = new Intl.DateTimeFormat(
    "en-AU",
    {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    }
);

const monthFormatter = new Intl.DateTimeFormat(
    "en-AU",
    {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    }
);

function parseChartDate(date: string): Date {
    if (!isValidDateString(date)) {
        throw new Error(`Invalid chart date: ${date}`);
    }

    return new Date(`${date}T00:00:00Z`);
}

export function formatChartAxisMoney(amountMinor: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
    if (!Number.isSafeInteger(amountMinor)) {
        throw new Error("Invalid chart money amount.");
    }

    return new Intl.NumberFormat("en-AU", {
        style: "currency",
        currency,
        notation: "compact",
        compactDisplay: "short",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amountMinor / MINOR_UNIT_FACTOR);
}

export function formatSignedChartMoney(amountMinor: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
    const formatted = formatMoney(amountMinor, currency);

    return amountMinor > 0 ? `+${formatted}` : formatted;
}

export function formatCashFlowAxisLabel(point: CashFlowSeriesPoint, granularity: CashFlowGranularity): string {
    const startDate = parseChartDate(point.startDate);

    switch (granularity) {
        case "day":
        case "week":
            return shortDateFormatter.format(startDate);

        case "month":
            return monthFormatter.format(startDate);
    }
}

export function formatChartDateRange(range: DateRange | null): string {
    if (range === null) {
        return "All time";
    }

    const startDate = parseChartDate(range.startDate);
    const endDate = parseChartDate( range.endDate);

    if (range.startDate > range.endDate) {
        throw new Error("Invalid chart date range.");
    }

    if (range.startDate === range.endDate) {
        return fullDateFormatter.format(startDate);
    }

    return fullDateFormatter.formatRange(startDate, endDate);
}

export function formatCashFlowTooltipLabel(point: CashFlowSeriesPoint): string {
    return formatChartDateRange({
        startDate: point.startDate,
        endDate: point.endDate,
    });
}
