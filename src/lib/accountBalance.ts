import type { Account } from "../types/account";
import type { Transaction } from "../types/transaction";
import type { AccountBalance, BalanceOptions } from "../types/balance";

import { addMoney, subtractMoney, sumMoney, isValidMinorAmount, isValidTransactionAmount } from "./money";
import { getTodayDate, isValidDateString } from "./date";
import { sortTransactionsByDate } from "./transactions";

function isRelatedTransaction(transaction: Transaction, accountId: string): boolean {
    if (transaction.type === "transfer") {
        return (transaction.fromAccountId === accountId || transaction.toAccountId === accountId);
    }

    return transaction.accountId === accountId;
}

function assertValidAccount(account: Account): void {
    if (!isValidMinorAmount(account.openingBalanceMinor)) {
        throw new Error(`Invalid opening balance: ${account.id}`);
    }

    if (!isValidDateString(account.openingBalanceDate)) {
        throw new Error(`Invalid opening balance date: ${account.id}`);
    }
}

function assertValidAccountTransaction(transaction: Transaction, account: Account): void {
    if (!isValidTransactionAmount(transaction.amountMinor)) {
        throw new Error(`Invalid transaction amount: ${transaction.id}`);
    }

    if (!isValidDateString(transaction.date)) {
        throw new Error(`Invalid transaction date: ${transaction.id}`);
    }

    if (transaction.currency !== account.currency) {
        throw new Error(`Currency mismatch: ${transaction.id}`);
    }

    if (transaction.date < account.openingBalanceDate) {
        throw new Error(`Transaction before opening balance: ${transaction.id}`);
    }

    if (transaction.type === "transfer" && transaction.fromAccountId === transaction.toAccountId) {
        throw new Error(`Invalid self-transfer: ${transaction.id}`);
    }
}

export function getAccountTransactionHistory(accountId: string, transactions: readonly Transaction[]): Transaction[] {
    const relatedTransactions = transactions.filter((transaction) => isRelatedTransaction(transaction, accountId));
    return sortTransactionsByDate(relatedTransactions);
}

export function calculateAccountBalance(account: Account, transactions: readonly Transaction[], asOfDate: string = getTodayDate()): AccountBalance {
    assertValidAccount(account);

    if (!isValidDateString(asOfDate)) {
        throw new Error("Invalid balance date.");
    }

    if (asOfDate < account.openingBalanceDate) {
        throw new Error("Balance date predates account opening balance.");
    }

    let incomeMinor = 0;
    let expenseMinor = 0;
    let incomingTransferMinor = 0;
    let outgoingTransferMinor = 0;

    const seenIds = new Set<string>();

    for (const transaction of transactions) {
        if (!isRelatedTransaction(transaction, account.id)) {
            continue;
        }

        assertValidAccountTransaction(transaction, account);

        if (seenIds.has(transaction.id)) {
            throw new Error(`Duplicate transaction: ${transaction.id}`);
        }

        seenIds.add(transaction.id);

        if (transaction.date > asOfDate) {
            continue;
        }

        switch (transaction.type) {
            case "income":
                incomeMinor = addMoney(incomeMinor, transaction.amountMinor);
                break;

            case "expense":
                expenseMinor = addMoney(expenseMinor, transaction.amountMinor);
                break;

            case "transfer":
                if (transaction.toAccountId === account.id) {
                    incomingTransferMinor = addMoney(incomingTransferMinor, transaction.amountMinor);
                }

                if (transaction.fromAccountId === account.id) {
                    outgoingTransferMinor = addMoney(outgoingTransferMinor, transaction.amountMinor);
                }

                break;
        }
    }

    const totalIncomingMinor = addMoney(incomeMinor, incomingTransferMinor);
    const totalOutgoingMinor = addMoney(expenseMinor, outgoingTransferMinor);
    const netMovementMinor = subtractMoney(totalIncomingMinor, totalOutgoingMinor);
    const balanceMinor = addMoney(account.openingBalanceMinor, netMovementMinor);

    return {
        accountId: account.id,
        currency: account.currency,
        asOfDate,
        openingBalanceMinor: account.openingBalanceMinor,
        incomeMinor,
        expenseMinor,
        incomingTransferMinor,
        outgoingTransferMinor,
        netMovementMinor,
        balanceMinor,
    };
}

export function calculateAccountBalances(accounts: readonly Account[], transactions: readonly Transaction[], options: BalanceOptions = {}): AccountBalance[] {
    const {asOfDate = getTodayDate(), includeArchived = true} = options;

    if (!isValidDateString(asOfDate)) {
        throw new Error("Invalid balance date.");
    }

    const seenIds = new Set<string>();

    for (const account of accounts) {
        assertValidAccount(account);

        if (seenIds.has(account.id)) {
            throw new Error(`Duplicate account: ${account.id}`);
        }

        seenIds.add(account.id);
    }

    return accounts.filter((account) => includeArchived || !account.isArchived)
        .filter((account) => account.openingBalanceDate <= asOfDate)
        .map((account) => calculateAccountBalance(account, transactions, asOfDate));
}

export function calculateTotalBalance(accounts: readonly Account[], transactions: readonly Transaction[], options: BalanceOptions = {}): number {
    const balances = calculateAccountBalances(accounts, transactions, options);
    const currencies = new Set(balances.map((balance) => balance.currency));

    if (currencies.size > 1) {
        throw new Error("Cannot combine balances with different currencies.");
    }

    return sumMoney(balances.map((balance) => balance.balanceMinor));
}