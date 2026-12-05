import { describe, expect, it } from "vitest";

import { mockTransactions } from "../data/mockTransactions";

import {
    filterTransactionsByDateRange,
    filterTransactionsByPeriod,
    sortTransactionsByDate,
} from "./transactions";

describe("filterTransactionsByDateRange", () => {
    it("includes all November transactions", () => {
        const result = filterTransactionsByDateRange(
            mockTransactions,
            {
                startDate: "2026-11-01",
                endDate: "2026-11-30",
            }
        );

        expect(result).toHaveLength(25);
    });

    it("returns an empty array for an empty period", () => {
        const result = filterTransactionsByDateRange(
            mockTransactions,
            {
                startDate: "2026-12-01",
                endDate: "2026-12-31",
            }
        );

        expect(result).toEqual([]);
    });

    it("includes transactions on range boundaries", () => {
        const result = filterTransactionsByDateRange(
            mockTransactions,
            {
                startDate: "2026-11-06",
                endDate: "2026-11-07",
            }
        );

        expect(result.map((item) => item.id).sort()).toEqual(["txn-001", "txn-017", "txn-023"]);
    });

    it("handles an empty transaction list", () => {
        expect(filterTransactionsByDateRange([], { startDate: "2026-11-01", endDate: "2026-11-30" })).toEqual([]);
    });

    it("rejects invalid ranges", () => {
        expect(() => filterTransactionsByDateRange(
            mockTransactions,
            {
                startDate: "2026-11-30",
                endDate: "2026-11-01",
            }
        )).toThrow();
    });

    it("rejects invalid transaction dates", () => {
        const invalidTransaction = {
            ...mockTransactions[0]!,
            date: "invalid",
        };

        expect(() => filterTransactionsByDateRange(
            [invalidTransaction],
            {
                startDate: "2026-11-01",
                endDate: "2026-11-30",
            }
        )).toThrow();
    });
});

describe("filterTransactionsByPeriod", () => {
    it("filters today's transactions", () => {
        const result = filterTransactionsByPeriod(
            mockTransactions,
            { type: "today" },
            "2026-11-06"
        );

        expect(result).toHaveLength(1);
        expect(result[0]?.id).toBe("txn-001");
    });

    it("filters weekly transactions", () => {
        const result = filterTransactionsByPeriod(
            mockTransactions,
            { type: "week" },
            "2026-11-11"
        );

        expect(result).toHaveLength(5);
    });

    it("filters monthly transactions", () => {
        expect(filterTransactionsByPeriod(
            mockTransactions,
            { type: "month" },
            "2026-11-15"
        )).toHaveLength(25);
    });

    it("filters yearly transactions", () => {
        expect(filterTransactionsByPeriod(
            mockTransactions,
            { type: "year" },
            "2026-11-15"
        )).toHaveLength(25);
    });

    it("returns a copy for all-time transactions", () => {
        const result = filterTransactionsByPeriod(
            mockTransactions,
            { type: "all" },
            "2026-11-15"
        );

        expect(result).toEqual(mockTransactions);
        expect(result).not.toBe(mockTransactions);
    });

    it("supports custom periods", () => {
        const result = filterTransactionsByPeriod(
            mockTransactions,
            {
                type: "custom",
                range: {
                    startDate: "2026-11-06",
                    endDate: "2026-11-07",
                },
            },
            "2026-11-15"
        );

        expect(result).toHaveLength(3);
    });

    it("rejects invalid dates even for all time", () => {
        const invalidTransaction = {
            ...mockTransactions[0]!,
            date: "invalid",
        };

        expect(() =>
            filterTransactionsByPeriod(
                [invalidTransaction],
                { type: "all" },
                "2026-11-15"
            )
        ).toThrow();
    });
});

describe("sortTransactionsByDate", () => {
    it("sorts transactions newest first by default", () => {
        const result = sortTransactionsByDate(mockTransactions);

        expect(result[0]?.date).toBe("2026-11-28");
        expect(result.at(-1)?.date).toBe("2026-11-02");
    });

    it("sorts transactions oldest first", () => {
        const result = sortTransactionsByDate(mockTransactions, "asc");

        expect(result[0]?.date).toBe("2026-11-02");
        expect(result.at(-1)?.date).toBe("2026-11-28");
    });

    it("does not mutate the original array", () => {
        const original = [...mockTransactions];
        sortTransactionsByDate(mockTransactions, "asc");

        expect(mockTransactions).toEqual(original);
    });

    it("handles empty transaction arrays", () => {
        expect(sortTransactionsByDate([])).toEqual([]);
    });

    it("rejects invalid transaction dates", () => {
        const invalidTransaction = {
            ...mockTransactions[0]!,
            date: "invalid",
        };

        expect(() => sortTransactionsByDate([invalidTransaction])).toThrow();
    });
});