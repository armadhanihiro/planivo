export type CategoryType = "income" | "expense";

export type ExpenseClassification =
    | "needs"
    | "wants"
    | "obligations"
    | "unclassified";

type BaseCategory = {
    id: string;
    name: string;
    icon: string;
    color: string;
    isSystem: boolean;
    isArchived: boolean;
};

export type IncomeCategory = BaseCategory & {
    type: "income";
};

export type ExpenseCategory = BaseCategory & {
    type: "expense";
    classification: ExpenseClassification;
};

export type Category =
    | IncomeCategory
    | ExpenseCategory;