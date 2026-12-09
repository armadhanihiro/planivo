import { describe, expect, it } from "vitest";

import type { CashFlowSeriesPoint } from "../types/cashFlowSeries";

import {
    formatChartAxisMoney,
    formatSignedChartMoney,
    formatCashFlowAxisLabel,
    formatChartDateRange,
    formatCashFlowTooltipLabel,
} from "./chartFormatters";

function createPoint(startDate: string, endDate: string = startDate): CashFlowSeriesPoint {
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

describe("formatChartAxisMoney", () => {
    it("formats zero", () => {
        expect(formatChartAxisMoney(0)).toBe("$0");
    });

    it("converts minor units to currency units", () => {
        expect(formatChartAxisMoney(1250)).toBe("$12.5");
    });

    it("formats amounts below one thousand", () => {
        expect(formatChartAxisMoney(60000)).toBe("$600");
    });

    it("formats thousands using compact notation", () => {
        expect(formatChartAxisMoney(240000)).toBe("$2.4K");
    });

    it("formats millions using compact notation", () => {
        expect(formatChartAxisMoney(100000000)).toBe("$1M");
    });

    it("rejects non-integer minor units", () => {
        expect(() => formatChartAxisMoney(10.5)).toThrow();
    });

    it("rejects unsafe integer amounts", () => {
        expect(() => formatChartAxisMoney(Number.MAX_SAFE_INTEGER + 1)).toThrow();
    });
});

describe("formatSignedChartMoney", () => {
    it("adds a positive sign to positive amounts", () => {
        expect(formatSignedChartMoney(302000)).toBe("+$3,020.00");
    });

    it("preserves the negative sign", () => {
        expect(formatSignedChartMoney(-60000)).toBe("-$600.00");
    });

    it("does not add a sign to zero", () => {
        expect(formatSignedChartMoney(0)).toBe("$0.00");
    });
});

describe("formatCashFlowAxisLabel", () => {
    it("formats daily labels", () => {
        expect(formatCashFlowAxisLabel(createPoint("2026-11-06"), "day")).toBe("6 Nov");
    });

    it("formats weekly labels using the start date", () => {
        expect(formatCashFlowAxisLabel(createPoint("2026-11-02", "2026-11-08"), "week")).toBe("2 Nov");
    });

    it("formats monthly labels", () => {
        expect(formatCashFlowAxisLabel(createPoint("2026-11-01", "2026-11-30"), "month")).toBe("Nov 2026");
    });

    it("rejects invalid dates", () => {
        expect(() => formatCashFlowAxisLabel(createPoint("2026-02-30"), "day")).toThrow();
    });
});

describe("formatChartDateRange", () => {
    it("formats a null range as all time", () => {
        expect(formatChartDateRange(null)).toBe("All time");
    });

    it("formats a single date", () => {
        expect(formatChartDateRange({startDate: "2026-11-06", endDate: "2026-11-06"})).toBe("6 November 2026");
    });

    it("formats a range within the same month", () => {
        const result = formatChartDateRange({startDate: "2026-11-02", endDate: "2026-11-08"});

        expect(result).toContain("2");
        expect(result).toContain("8");
        expect(result).toContain("November");
        expect(result).toContain("2026");
    });

    it("formats a range spanning different years", () => {
        const result = formatChartDateRange({startDate: "2026-12-30", endDate: "2027-01-02"});

        expect(result).toContain("December");
        expect(result).toContain("January");
        expect(result).toContain("2026");
        expect(result).toContain("2027");
    });

    it("rejects reversed date ranges", () => {
        expect(() => formatChartDateRange({startDate: "2026-11-30", endDate: "2026-11-01"})).toThrow();
    });

    it("rejects invalid range dates", () => {
        expect(() => formatChartDateRange({startDate: "2026-11-01", endDate: "2026-11-31"})).toThrow();
    });
});

describe("formatCashFlowTooltipLabel", () => {
    it("formats a single-day tooltip", () => {
        expect(formatCashFlowTooltipLabel(createPoint("2026-11-06"))).toBe("6 November 2026");
    });

    it("preserves partial-month boundaries", () => {
        const result = formatCashFlowTooltipLabel(createPoint("2026-11-02", "2026-11-28"));
        expect(result).toBe(formatChartDateRange({startDate: "2026-11-02", endDate: "2026-11-28"}));
    });
});
