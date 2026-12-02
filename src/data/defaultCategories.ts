import type {
    Category,
    IncomeCategory,
    ExpenseCategory,
    ExpenseClassification,
} from "../types/category";

function createIncomeCategory(id: string, name: string, icon: string, color: string): IncomeCategory {
    return {
        id: `income-${id}`,
        name,
        type: "income",
        icon,
        color,
        isSystem: true,
        isArchived: false,
    };
}

function createExpenseCategory(id: string, name: string, icon: string, color: string, classification: ExpenseClassification): ExpenseCategory {
    return {
        id: `expense-${id}`,
        name,
        type: "expense",
        icon,
        color,
        classification,
        isSystem: true,
        isArchived: false,
    };
}

export const defaultIncomeCategories: readonly IncomeCategory[] = [
    createIncomeCategory("salary", "Salary", "briefcase", "#10b981"),
    createIncomeCategory("gig-work", "Gig Work", "car", "#14b8a6"),
    createIncomeCategory("freelance", "Freelance", "laptop", "#06b6d4"),
    createIncomeCategory("business", "Business", "store", "#3b82f6"),
    createIncomeCategory("investment", "Investment Income", "trending-up", "#6366f1"),
    createIncomeCategory("interest", "Interest", "landmark", "#8b5cf6"),
    createIncomeCategory("gifts", "Gifts", "gift", "#ec4899"),
    createIncomeCategory("other", "Other Income", "circle-plus", "#64748b"),
];

export const defaultExpenseCategories: readonly ExpenseCategory[] = [
    createExpenseCategory("housing", "Housing", "house", "#3b82f6", "needs"),
    createExpenseCategory("groceries", "Groceries", "shopping-basket", "#22c55e", "needs"),
    createExpenseCategory("dining", "Dining Out", "utensils", "#f97316", "wants"),
    createExpenseCategory("transport", "Transport", "bus", "#06b6d4", "needs"),
    createExpenseCategory("fuel", "Fuel", "fuel", "#eab308", "needs"),
    createExpenseCategory("utilities", "Utilities", "zap", "#f59e0b", "needs"),
    createExpenseCategory("healthcare", "Healthcare", "heart-pulse", "#ef4444", "needs"),
    createExpenseCategory("insurance", "Insurance", "shield-check", "#6366f1", "obligations"),
    createExpenseCategory("education", "Education", "graduation-cap", "#8b5cf6", "needs"),
    createExpenseCategory("shopping", "Shopping", "shopping-bag", "#ec4899", "wants"),
    createExpenseCategory("entertainment", "Entertainment", "film", "#a855f7", "wants"),
    createExpenseCategory("subscriptions", "Subscriptions", "repeat", "#64748b", "wants"),
    createExpenseCategory("travel", "Travel", "plane", "#0ea5e9", "wants"),
    createExpenseCategory("personal-care", "Personal Care", "sparkles", "#f472b6", "needs"),
    createExpenseCategory("gifts", "Gifts & Donations", "gift", "#fb7185", "wants"),
    createExpenseCategory("interest-fees", "Interest & Fees", "credit-card", "#dc2626", "obligations"),
    createExpenseCategory("taxes", "Taxes", "receipt", "#78716c", "obligations"),
    createExpenseCategory("other", "Other Expenses", "ellipsis", "#94a3b8", "unclassified"),
];

export const defaultCategories: readonly Category[] = [
    ...defaultIncomeCategories,
    ...defaultExpenseCategories,
];