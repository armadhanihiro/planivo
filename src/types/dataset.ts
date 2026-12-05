import type { Account } from "./account";
import type { Category } from "./category";
import type { Transaction } from "./transaction";
import type { TransactionValidationCode } from "./validation";

export type FinancialDataset = {
    accounts: readonly Account[];
    categories: readonly Category[];
    transactions: readonly Transaction[];
};

export type DatasetValidationCode =
    | TransactionValidationCode
    | "INVALID_ACCOUNT_ID"
    | "DUPLICATE_ACCOUNT_ID"
    | "INVALID_OPENING_BALANCE"
    | "INVALID_OPENING_BALANCE_DATE"
    | "INVALID_CATEGORY_ID"
    | "DUPLICATE_CATEGORY_ID"
    | "INVALID_CURRENCY"
    | "INVALID_CATEGORY_TYPE"
    | "INVALID_CLASSIFICATION"
    | "INVALID_TRANSACTION_TYPE";

export type DatasetValidationIssue = {
    entity: "account" | "category" | "transaction";
    entityId: string;
    code: DatasetValidationCode;
    field: string;
    message: string;
};

export type DatasetValidationResult = {
    isValid: boolean;
    errors: DatasetValidationIssue[];
};

export type DatasetValidationOptions = {
    referenceDate?: string;
    allowFutureDate?: boolean;
};