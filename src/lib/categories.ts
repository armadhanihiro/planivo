import type {
    Category,
    CategoryType,
    IncomeCategory,
    ExpenseCategory,
    ExpenseClassification,
} from "../types/category";

export function getCategoryById(categories: readonly Category[], categoryId: string): Category | undefined {
    return categories.find((category) => category.id === categoryId);
}

export function getActiveCategories(categories: readonly Category[]): Category[] {
    return categories.filter((category) => !category.isArchived);
}

export function getIncomeCategories(categories: readonly Category[]): IncomeCategory[] {
    return categories.filter((category): category is IncomeCategory => category.type === "income" && !category.isArchived);
}

export function getExpenseCategories(categories: readonly Category[]): ExpenseCategory[] {
    return categories.filter((category): category is ExpenseCategory => category.type === "expense" && !category.isArchived);
}

export function getCategoriesByClassification(categories: readonly Category[], classification: ExpenseClassification): ExpenseCategory[] {
    return getExpenseCategories(categories).filter((category) => category.classification === classification);
}

export function isCategoryCompatible(category: Category, transactionType: CategoryType): boolean {
    return (!category.isArchived && category.type === transactionType);
}