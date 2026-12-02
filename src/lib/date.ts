import type {
    DateRange,
    PeriodSelection,
} from "../types/date";

export function isValidDateString(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    if (value.startsWith("0000-")) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return (!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value);
}

function assertValidDateString(value: string): void {
    if (!isValidDateString(value)) {
        throw new Error(`Invalid date: ${value}`);
    }
}

function parseCalendarDate(value: string): Date {
    assertValidDateString(value);
    return new Date(`${value}T00:00:00.000Z`);
}

function formatCalendarDate(date: Date): string {
    const result = date.toISOString().slice(0, 10);
    assertValidDateString(result);

    return result;
}

export function getTodayDate(now: Date = new Date()): string {
    if (Number.isNaN(now.getTime())) {
        throw new Error("Invalid reference date.");
    }

    const year = String(now.getFullYear()).padStart(4, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const result = `${year}-${month}-${day}`;
    assertValidDateString(result);

    return result;
}

export function addDays(date: string, days: number): string {
    if (!Number.isSafeInteger(days)) {
        throw new Error("Days must be an integer.");
    }

    const parsed = parseCalendarDate(date);
    parsed.setUTCDate(parsed.getUTCDate() + days);

    return formatCalendarDate(parsed);
}

export function getWeekRange(referenceDate: string): DateRange {
    const parsed = parseCalendarDate(referenceDate);
    const dayOfWeek = parsed.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;
    const startDate = addDays(referenceDate, -daysSinceMonday);

    return {
        startDate,
        endDate: addDays(startDate, 6),
    };
}

export function getMonthRange(referenceDate: string): DateRange {
    const parsed = parseCalendarDate(referenceDate);
    parsed.setUTCDate(1);
    const startDate = formatCalendarDate(parsed);
    parsed.setUTCMonth(parsed.getUTCMonth() + 1, 0);

    return {
        startDate,
        endDate: formatCalendarDate(parsed),
    };
}

export function getYearRange(referenceDate: string): DateRange {
    assertValidDateString(referenceDate);
    const year = referenceDate.slice(0, 4);

    return {
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
    };
}

export function isValidDateRange(range: DateRange): boolean {
    return (isValidDateString(range.startDate) && isValidDateString(range.endDate) && range.startDate <= range.endDate);
}

export function isDateInRange(date: string, range: DateRange): boolean {
    assertValidDateString(date);

    if (!isValidDateRange(range)) {
        throw new Error("Invalid date range.");
    }

    return (date >= range.startDate && date <= range.endDate);
}

export function resolvePeriodRange(period: PeriodSelection, referenceDate: string = getTodayDate()): DateRange | null {
    assertValidDateString(referenceDate);

    switch (period.type) {
        case "today":
            return {
                startDate: referenceDate,
                endDate: referenceDate,
            };

        case "week":
            return getWeekRange(referenceDate);

        case "month":
            return getMonthRange(referenceDate);

        case "year":
            return getYearRange(referenceDate);

        case "all":
            return null;

        case "custom":
            if (!isValidDateRange(period.range)) {
                throw new Error("Invalid custom date range.");
            }

            return { ...period.range };
    }
}