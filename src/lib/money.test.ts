import {
    describe,
    expect,
    it,
} from "vitest";

import {
    parseMoneyInput,
    formatMoney,
    isValidMinorAmount,
    isValidTransactionAmount,
    addMoney,
    subtractMoney,
    sumMoney,
} from "./money";

describe("parseMoneyInput", () => {
    it.each([
        ["125.50", 12550],
        ["125.5", 12550],
        ["100", 10000],
        ["0.01", 1],
        ["0.10", 10],
        ["0.20", 20],
        [" 25.50 ", 2550],
        ["001.50", 150],
    ])("parses %s into %i minor units", (input, expected) => {
        expect(parseMoneyInput(input)).toBe(expected);
    });

    it.each([
        "",
        " ",
        "abc",
        "0",
        "0.00",
        "-50",
        "12.345",
        "1,000.00",
        "1e3",
        "Infinity",
        "NaN",
        "12.",
        ".50",
        "999999999999999999999",
    ])("rejects invalid input: %s", (input) => {
        expect(parseMoneyInput(input)).toBeNull();
    });
});

describe("formatMoney", () => {
    it("formats AUD minor units", () => {
        expect(formatMoney(12550)).toBe("$125.50");
    });

    it("formats zero", () => {
        expect(formatMoney(0)).toBe("$0.00");
    });

    it("formats negative balances", () => {
        expect(formatMoney(-5000)).toBe("-$50.00");
    });

    it("rejects fractional minor units", () => {
        expect(() => formatMoney(12.5)).toThrow();
    });
});

describe("isValidMinorAmount", () => {
    it.each([0, 100, -100, Number.MAX_SAFE_INTEGER])(
        "accepts valid integer: %s",
        (amount) => {
            expect(isValidMinorAmount(amount)).toBe(true);
        }
    );

    it.each([
        1.5,
        NaN,
        Infinity,
        -Infinity,
        Number.MAX_SAFE_INTEGER + 1,
    ])("rejects invalid integer: %s", (amount) => {
        expect(isValidMinorAmount(amount)).toBe(false);
    });
});

describe("isValidTransactionAmount", () => {
    it("accepts positive integer amounts", () => {
        expect(isValidTransactionAmount(100)).toBe(true);
    });

    it.each([0, -100, 1.5, NaN, Infinity])(
        "rejects invalid transaction amount: %s",
        (amount) => {
            expect(isValidTransactionAmount(amount)).toBe(false);
        }
    );
});

describe("addMoney", () => {
    it("adds minor units accurately", () => {
        expect(addMoney(10, 20)).toBe(30);
    });

    it("supports negative balances", () => {
        expect(addMoney(-100, 50)).toBe(-50);
    });

    it("rejects invalid operands", () => {
        expect(() => addMoney(1.5, 100)).toThrow();
    });

    it("rejects integer overflow", () => {
        expect(() => addMoney(Number.MAX_SAFE_INTEGER, 1)).toThrow();
    });
});

describe("subtractMoney", () => {
    it("subtracts minor units accurately", () => {
        expect(subtractMoney(1000, 250)).toBe(750);
    });

    it("supports negative results", () => {
        expect(subtractMoney(100, 250)).toBe(-150);
    });

    it("rejects invalid operands", () => {
        expect(() => subtractMoney(100, NaN)).toThrow();
    });

    it("rejects integer underflow", () => {
        expect(() => subtractMoney(Number.MIN_SAFE_INTEGER, 1)).toThrow();
    });
});

describe("sumMoney", () => {
    it("sums multiple amounts", () => {
        expect(sumMoney([100, 200, 300])).toBe(600);
    });

    it("returns zero for an empty array", () => {
        expect(sumMoney([])).toBe(0);
    });

    it("supports mixed positive and negative amounts", () => {
        expect(sumMoney([1000, -300, 200])).toBe(900);
    });

    it("rejects invalid amounts", () => {
        expect(() => sumMoney([100, 1.5])).toThrow();
    });
});