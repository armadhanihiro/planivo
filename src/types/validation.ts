export type TransactionValidationCode =
    | "INVALID_ID"
    | "DUPLICATE_ID"
    | "INVALID_AMOUNT"
    | "INVALID_DATE"
    | "FUTURE_DATE"
    | "INVALID_DESCRIPTION"
    | "ACCOUNT_NOT_FOUND"
    | "ACCOUNT_ARCHIVED"
    | "CURRENCY_MISMATCH"
    | "CATEGORY_NOT_FOUND"
    | "CATEGORY_ARCHIVED"
    | "CATEGORY_TYPE_MISMATCH"
    | "SAME_ACCOUNT_TRANSFER"
    | "BEFORE_OPENING_BALANCE";

export type ValidationIssue = {
    code: TransactionValidationCode;
    field: string;
    message: string;
};

export type ValidationResult =
    | {
        isValid: true;
        errors: [];
    }
    | {
        isValid: false;
        errors: ValidationIssue[];
    };