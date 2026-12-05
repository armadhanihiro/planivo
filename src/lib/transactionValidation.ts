import type { Account } from "../types/account";
import type { Category } from "../types/category";
import type { Transaction } from "../types/transaction";
import type { ValidationIssue, ValidationResult } from "../types/validation";

import { isValidTransactionAmount } from "./money";
import { getTodayDate, isValidDateString } from "./date";
import { getCategoryById } from "./categories";

export type TransactionValidationContext = {
    accounts: readonly Account[];
    categories: readonly Category[];
    existingTransactions?: readonly Transaction[];
    referenceDate?: string;
    allowFutureDate?: boolean;
    mode?: "create" | "update" | "historical";
};

export function validateTransaction(transaction: Transaction, context: TransactionValidationContext): ValidationResult {
    const {
        accounts,
        categories,
        existingTransactions = [],
        referenceDate = getTodayDate(),
        allowFutureDate = false,
        mode = "create",
    } = context;

    const errors: ValidationIssue[] = [];

    if (!isValidDateString(referenceDate)) {
        throw new Error("Invalid reference date.");
    }

    const hasValidDate = isValidDateString(transaction.date);

    // Basic validation

    if (!transaction.id.trim()) {
        errors.push({
            code: "INVALID_ID",
            field: "id",
            message: "Transaction ID is required.",
        });
    }

    if (mode === "create" && existingTransactions.some((item) => item.id === transaction.id)) {
        errors.push({
            code: "DUPLICATE_ID",
            field: "id",
            message: "Transaction ID already exists.",
        });
    }

    if (!isValidTransactionAmount(transaction.amountMinor)) {
        errors.push({
            code: "INVALID_AMOUNT",
            field: "amountMinor",
            message: "Transaction amount must be a positive safe integer.",
        });
    }

    if (!hasValidDate) {
        errors.push({
            code: "INVALID_DATE",
            field: "date",
            message: "Transaction date is invalid.",
        });
    } else if (!allowFutureDate && transaction.date > referenceDate) {
        errors.push({
            code: "FUTURE_DATE",
            field: "date",
            message: "Transaction date cannot be in the future.",
        });
    }

    if (transaction.description.length > 250) {
        errors.push({
            code: "INVALID_DESCRIPTION",
            field: "description",
            message: "Description cannot exceed 250 characters.",
        });
    }

    // Account validation

    function validateAccount(accountId: string, field: string): void {
        const account = accounts.find((item) => item.id === accountId);

        if (!account) {
            errors.push({
                code: "ACCOUNT_NOT_FOUND",
                field,
                message: "Referenced account does not exist.",
            });

            return;
        }

        if (account.isArchived && mode !== "historical") {
            errors.push({
                code: "ACCOUNT_ARCHIVED",
                field,
                message: "Referenced account is archived.",
            });
        }

        if (account.currency !== transaction.currency) {
            errors.push({
                code: "CURRENCY_MISMATCH",
                field,
                message: "Transaction currency does not match account currency.",
            });
        }

        if (hasValidDate && transaction.date < account.openingBalanceDate) {
            errors.push({
                code: "BEFORE_OPENING_BALANCE",
                field: "date",
                message: `Transaction predates the opening balance of ${account.name}.`,
            });
        }
    }

    // Transfer validation

    if (transaction.type === "transfer") {
        if (transaction.fromAccountId === transaction.toAccountId) {
            errors.push({
                code: "SAME_ACCOUNT_TRANSFER",
                field: "toAccountId",
                message: "Source and destination accounts must be different.",
            });
        }

        validateAccount(transaction.fromAccountId, "fromAccountId");
        validateAccount(transaction.toAccountId, "toAccountId");
    } else {
        validateAccount(transaction.accountId, "accountId");

        // Category validation

        const category = getCategoryById(categories, transaction.categoryId);

        if (!category) {
            errors.push({
                code: "CATEGORY_NOT_FOUND",
                field: "categoryId",
                message: "Referenced category does not exist.",
            });
        } else {
            if (category.isArchived && mode !== "historical"
            ) {
                errors.push({
                    code: "CATEGORY_ARCHIVED",
                    field: "categoryId",
                    message: "Referenced category is archived.",
                });
            }

            if (category.type !== transaction.type) {
                errors.push({
                    code: "CATEGORY_TYPE_MISMATCH",
                    field: "categoryId",
                    message: "Category type does not match transaction type.",
                });
            }
        }
    }

    if (errors.length > 0) {
        return {
            isValid: false,
            errors,
        };
    }

    return {
        isValid: true,
        errors: [],
    };
}