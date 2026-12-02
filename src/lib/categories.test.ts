import { describe, expect, it } from "vitest";

import {
    defaultCategories,
    defaultIncomeCategories,
    defaultExpenseCategories,
} from "../data/defaultCategories";

import {
    getCategoryById,
    getActiveCategories,
    getIncomeCategories,
    getExpenseCategories,
    getCategoriesByClassification,
    isCategoryCompatible,
} from "./categories";

import type { Category } from "../types/category";

describe("defaultCategories", () => {
    it("provides 26 default categories", () => {
        expect(defaultCategories).toHaveLength(26);
    });

    it("provides 8 income categories", () => {
        expect(defaultIncomeCategories).toHaveLength(8);
    });

    it("provides 18 expense categories", () => {
        expect(defaultExpenseCategories).toHaveLength(18);
    });

    it("uses unique category IDs", () => {
        const ids = defaultCategories.map((category) => category.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("marks all default categories as system categories", () => {
        expect(defaultCategories.every((category) => category.isSystem)).toBe(true);
    });

    it("provides active categories by default", () => {
        expect(defaultCategories.every((category) => !category.isArchived)).toBe(true);
    });

    it("provides valid hex colors", () => {
        expect(defaultCategories.every((category) => /^#[0-9a-f]{6}$/i.test(category.color))).toBe(true);
    });
});

const archivedCategory: Category = {
    id: "expense-archived",
    name: "Archived Category",
    type: "expense",
    classification: "wants",
    icon: "archive",
    color: "#64748b",
    isSystem: false,
    isArchived: true,
};

const categories: readonly Category[] = [
    ...defaultCategories,
    archivedCategory,
];

describe("getCategoryById", () => {
    it("finds an existing category", () => {
        expect(getCategoryById(categories, "income-salary")?.name).toBe("Salary");
    });

    it("returns undefined for an unknown category", () => {
        expect(getCategoryById(categories, "unknown")).toBeUndefined();
    });

    it("finds archived categories for historical records", () => {
        expect(getCategoryById(categories, "expense-archived")).toEqual(archivedCategory);
    });
});

describe("getActiveCategories", () => {
    it("excludes archived categories", () => {
        expect(getActiveCategories(categories)).toHaveLength(26);
    });

    it("handles an empty category list", () => {
        expect(getActiveCategories([])).toEqual([]);
    });
});

describe("getIncomeCategories", () => {
    it("returns active income categories only", () => {
        const result = getIncomeCategories(categories);

        expect(result).toHaveLength(8);
        expect(result.every((category) => category.type === "income")).toBe(true);
    });
});

describe("getExpenseCategories", () => {
    it("returns active expense categories only", () => {
        const result = getExpenseCategories(categories);

        expect(result).toHaveLength(18);
        expect(result.every((category) => category.type === "expense")).toBe(true);
    });
});

describe("getCategoriesByClassification", () => {
    it.each([
        "needs",
        "wants",
        "obligations",
        "unclassified",
    ] as const)("filters %s categories", (classification) => {
        const result = getCategoriesByClassification(categories, classification);

        expect(result.length).toBeGreaterThan(0);
        expect(result.every((category) => category.classification === classification && !category.isArchived)).toBe(true);
    });
});

describe("isCategoryCompatible", () => {
    it("accepts income categories for income transactions", () => {
        const category = defaultIncomeCategories[0]!;
        expect(isCategoryCompatible(category, "income")).toBe(true);
    });

    it("accepts expense categories for expense transactions", () => {
        const category = defaultExpenseCategories[0]!;
        expect(isCategoryCompatible(category, "expense")).toBe(true);
    });

    it("rejects mismatched transaction types", () => {
        const category = defaultIncomeCategories[0]!;
        expect(isCategoryCompatible(category, "expense")).toBe(false);
    });

    it("rejects archived categories", () => {
        expect(isCategoryCompatible(archivedCategory, "expense")).toBe(false);
    });
});