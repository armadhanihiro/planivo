import { describe, expect, it } from "vitest";

import {
    isValidDateString,
    getTodayDate,
    addDays,
    getWeekRange,
    getMonthRange,
    getYearRange,
    isValidDateRange,
    isDateInRange,
    resolvePeriodRange,
} from "./date";

describe("isValidDateString", () => {
    it.each([
        "2026-11-01",
        "2026-12-31",
        "2024-02-29",
        "2000-02-29",
    ])("accepts valid date: %s", (date) => {
        expect(isValidDateString(date)).toBe(true);
    });

    it.each([
        "",
        "invalid",
        "2026-2-01",
        "2026-02-30",
        "2025-02-29",
        "1900-02-29",
        "2026-13-01",
        "2026-00-01",
        "2026-01-00",
        "0000-01-01",
        "2026-11-01T12:00:00Z",
    ])("rejects invalid date: %s", (date) => {
        expect(isValidDateString(date)).toBe(false);
    });
});

describe("getTodayDate", () => {
    it("formats a local calendar date", () => {
        const reference = new Date(2026, 10, 15, 23, 30);
        expect(getTodayDate(reference)).toBe("2026-11-15");
    });

    it("rejects invalid reference dates", () => {
        expect(() => getTodayDate(new Date(NaN))).toThrow();
    });
});

describe("addDays", () => {
    it("adds days within a month", () => {
        expect(addDays("2026-11-01", 5)).toBe("2026-11-06");
    });

    it("supports negative offsets", () => {
        expect(addDays("2026-11-10", -5)).toBe("2026-11-05");
    });

    it("crosses month boundaries", () => {
        expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    });

    it("crosses year boundaries", () => {
        expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    });

    it("supports leap years", () => {
        expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    });

    it("rejects fractional offsets", () => {
        expect(() =>addDays("2026-11-01", 1.5)).toThrow();
    });

    it("rejects invalid dates", () => {
        expect(() =>addDays("invalid", 1)).toThrow();
    });
});

describe("getWeekRange", () => {
    it("returns a Monday-to-Sunday range", () => {
        expect(getWeekRange("2026-11-11")).toEqual({
            startDate: "2026-11-09",
            endDate: "2026-11-15",
        });
    });

    it("handles Monday", () => {
        expect(getWeekRange("2026-11-09")).toEqual({
            startDate: "2026-11-09",
            endDate: "2026-11-15",
        });
    });

    it("handles Sunday", () => {
        expect(getWeekRange("2026-11-15")).toEqual({
            startDate: "2026-11-09",
            endDate: "2026-11-15",
        });
    });

    it("handles weeks spanning two months", () => {
        expect(getWeekRange("2026-12-03")).toEqual({
            startDate: "2026-11-30",
            endDate: "2026-12-06",
        });
    });
});

describe("getMonthRange", () => {
    it("handles a 30-day month", () => {
        expect(getMonthRange("2026-11-15")).toEqual({
            startDate: "2026-11-01",
            endDate: "2026-11-30",
        });
    });

    it("handles a 31-day month", () => {
        expect(getMonthRange("2026-12-15")).toEqual({
            startDate: "2026-12-01",
            endDate: "2026-12-31",
        });
    });

    it("handles February in a leap year", () => {
        expect(getMonthRange("2024-02-10")).toEqual({
            startDate: "2024-02-01",
            endDate: "2024-02-29",
        });
    });

    it("handles February in a common year", () => {
        expect(getMonthRange("2026-02-10")).toEqual({
            startDate: "2026-02-01",
            endDate: "2026-02-28",
        });
    });
});

describe("getYearRange", () => {
    it("returns the full calendar year", () => {
        expect(getYearRange("2026-11-15")).toEqual({
            startDate: "2026-01-01",
            endDate: "2026-12-31",
        });
    });
});

describe("isValidDateRange", () => {
    it("accepts a valid range", () => {
        expect(isValidDateRange({
            startDate: "2026-11-01",
            endDate: "2026-11-30",
        })).toBe(true);
    });

    it("accepts a single-day range", () => {
        expect(isValidDateRange({
            startDate: "2026-11-01",
            endDate: "2026-11-01",
        })).toBe(true);
    });

    it("rejects reversed ranges", () => {
        expect(isValidDateRange({
            startDate: "2026-11-30",
            endDate: "2026-11-01",
        })).toBe(false);
    });

    it("rejects invalid dates", () => {
        expect(isValidDateRange({
            startDate: "invalid",
            endDate: "2026-11-30",
        })).toBe(false);
    });
});

describe("isDateInRange", () => {
    const range = {
        startDate: "2026-11-01",
        endDate: "2026-11-30",
    };

    it.each([
        "2026-11-01",
        "2026-11-15",
        "2026-11-30",
    ])("includes date: %s", (date) => {
        expect(isDateInRange(date, range)).toBe(true);
    });

    it.each([
        "2026-10-31",
        "2026-12-01",
    ])("excludes date: %s", (date) => {
        expect(isDateInRange(date, range)).toBe(false);
    });

    it("rejects invalid input dates", () => {
        expect(() => isDateInRange("invalid", range)).toThrow();
    });

    it("rejects invalid ranges", () => {
        expect(() => isDateInRange("2026-11-15", { startDate: "2026-11-30", endDate: "2026-11-01" })).toThrow();
    });
});

describe("resolvePeriodRange", () => {
    const referenceDate = "2026-11-15";

    it("resolves today", () => {
        expect(resolvePeriodRange(
            { type: "today" },
            referenceDate
        )).toEqual({
            startDate: referenceDate,
            endDate: referenceDate,
        });
    });

    it("resolves week", () => {
        expect(resolvePeriodRange(
            { type: "week" },
            referenceDate
        )).toEqual({
            startDate: "2026-11-09",
            endDate: "2026-11-15",
        });
    });

    it("resolves month", () => {
        expect(resolvePeriodRange(
            { type: "month" },
            referenceDate
        )).toEqual({
            startDate: "2026-11-01",
            endDate: "2026-11-30",
        });
    });

    it("resolves year", () => {
        expect(resolvePeriodRange(
            { type: "year" },
            referenceDate
        )).toEqual({
            startDate: "2026-01-01",
            endDate: "2026-12-31",
        });
    });

    it("returns null for all time", () => {
        expect(resolvePeriodRange({ type: "all" }, referenceDate)).toBeNull();
    });

    it("resolves a custom range", () => {
        const range = {
            startDate: "2026-11-05",
            endDate: "2026-11-20",
        };

        expect(resolvePeriodRange({ type: "custom", range }, referenceDate)).toEqual(range);
    });

    it("rejects invalid custom ranges", () => {
        expect(() => resolvePeriodRange({
            type: "custom",
            range: {
                startDate: "2026-11-30",
                endDate: "2026-11-01",
            },
        }, referenceDate)).toThrow();
    });
});