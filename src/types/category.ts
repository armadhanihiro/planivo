export type CategoryType = "income" | "expense";

export type Category = {
    id: string;
    name: string;
    type: CategoryType;
    icon: string;
    color: string;
    isSystem: boolean;
    isArchived: boolean;
};