import type { DatasetValidationIssue, DatasetValidationResult, DatasetValidationOptions, FinancialDataset } from "../types/dataset";

import { DEFAULT_CURRENCY, isValidMinorAmount } from "./money";
import { getTodayDate, isValidDateString } from "./date";
import { validateTransaction } from "./transactionValidation";

export function validateFinancialDataset(dataset: FinancialDataset, options: DatasetValidationOptions = {}): DatasetValidationResult {
    const { accounts, categories, transactions } = dataset;
    const { referenceDate = getTodayDate(), allowFutureDate = false } = options;

    if (!isValidDateString(referenceDate)) {
        throw new Error("Invalid reference date.");
    }

    const errors: DatasetValidationIssue[] = [];

    const accountIds = new Set<string>();
    const categoryIds = new Set<string>();
    const transactionIds = new Set<string>();

    // Account integrity

    for (const account of accounts) {
        if (!account.id.trim()) {
            errors.push({
                entity: "account",
                entityId: account.id,
                code: "INVALID_ACCOUNT_ID",
                field: "id",
                message: "Account ID is required.",
            });
        }

        if (accountIds.has(account.id)) {
            errors.push({
                entity: "account",
                entityId: account.id,
                code: "DUPLICATE_ACCOUNT_ID",
                field: "id",
                message: "Duplicate account ID.",
            });
        }

        accountIds.add(account.id);

        if (!isValidMinorAmount(account.openingBalanceMinor)) {
            errors.push({
                entity: "account",
                entityId: account.id,
                code: "INVALID_OPENING_BALANCE",
                field: "openingBalanceMinor",
                message: "Invalid opening balance.",
            });
        }

        if (!isValidDateString(account.openingBalanceDate)) {
            errors.push({
                entity: "account",
                entityId: account.id,
                code: "INVALID_OPENING_BALANCE_DATE",
                field: "openingBalanceDate",
                message: "Invalid opening balance date.",
            });
        }

        if (account.currency !== DEFAULT_CURRENCY) {
            errors.push({
                entity: "account",
                entityId: account.id,
                code: "INVALID_CURRENCY",
                field: "currency",
                message: "Unsupported account currency.",
            });
        }
    }

    // Category integrity

    for (const category of categories) {
        if (!category.id.trim()) {
            errors.push({
                entity: "category",
                entityId: category.id,
                code: "INVALID_CATEGORY_ID",
                field: "id",
                message: "Category ID is required.",
            });
        }

        if (categoryIds.has(category.id)) {
            errors.push({
                entity: "category",
                entityId: category.id,
                code: "DUPLICATE_CATEGORY_ID",
                field: "id",
                message: "Duplicate category ID.",
            });
        }

        categoryIds.add(category.id);
        const categoryId = category.id;

        if (category.type !== "income" && category.type !== "expense") {
            errors.push({
                entity: "category",
                entityId: categoryId,
                code: "INVALID_CATEGORY_TYPE",
                field: "type",
                message: "Unsupported category type.",
            });
        }

        if (category.type === "expense" && !["needs", "wants", "obligations", "unclassified",].includes(category.classification)) {
            errors.push({
                entity: "category",
                entityId: category.id,
                code: "INVALID_CLASSIFICATION",
                field: "classification",
                message: "Invalid expense classification.",
            });
        }
    }

    // Transaction integrity

    for (const transaction of transactions) {
        if (transactionIds.has(transaction.id)) {
            errors.push({
                entity: "transaction",
                entityId: transaction.id,
                code: "DUPLICATE_ID",
                field: "id",
                message: "Duplicate transaction ID.",
            });
        }

        transactionIds.add(transaction.id);

        if (transaction.currency !== DEFAULT_CURRENCY) {
            errors.push({
                entity: "transaction",
                entityId: transaction.id,
                code: "INVALID_CURRENCY",
                field: "currency",
                message: "Unsupported transaction currency.",
            });
        }

        const transactionId = transaction.id;

        if (transaction.type !== "income" && transaction.type !== "expense" && transaction.type !== "transfer") {
            errors.push({
                entity: "transaction",
                entityId: transactionId,
                code: "INVALID_TRANSACTION_TYPE",
                field: "type",
                message: "Unsupported transaction type.",
            });

            continue;
        }

        const result = validateTransaction(
            transaction,
            {
                accounts,
                categories,
                referenceDate,
                allowFutureDate,
                mode: "historical",
            }
        );

        for (const issue of result.errors) {
            errors.push({
                entity: "transaction",
                entityId: transaction.id,
                ...issue,
            });
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

export function assertValidFinancialDataset(dataset: FinancialDataset, options: DatasetValidationOptions = {}): void {
    const result = validateFinancialDataset(dataset, options);

    if (!result.isValid) {
        const details = result.errors.map((issue) => `${issue.entity}:${issue.entityId} ` + `[${issue.code}] ${issue.message}`).join("; ");
        throw new Error(`Invalid financial dataset: ${details}`);
    }
}