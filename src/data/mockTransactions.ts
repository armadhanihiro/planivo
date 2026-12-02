import type {
    IncomeTransaction,
    ExpenseTransaction,
    TransferTransaction,
    Transaction,
} from "../types/transaction";

function createIncome(id: string, date: string, accountId: string, categoryId: string, amountMinor: number, description: string): IncomeTransaction {
    const timestamp = `${date}T12:00:00Z`;

    return {
        id: `txn-${id}`,
        type: "income",
        accountId,
        categoryId,
        amountMinor,
        currency: "AUD",
        date,
        description,
        createdAt: timestamp,
        updatedAt: timestamp,
    };
}

function createExpense(id: string, date: string, accountId: string, categoryId: string, amountMinor: number, description: string): ExpenseTransaction {
    const timestamp = `${date}T12:00:00Z`;

    return {
        id: `txn-${id}`,
        type: "expense",
        accountId,
        categoryId,
        amountMinor,
        currency: "AUD",
        date,
        description,
        createdAt: timestamp,
        updatedAt: timestamp,
    };
}

function createTransfer(id: string, date: string, fromAccountId: string, toAccountId: string, amountMinor: number, description: string): TransferTransaction {
    const timestamp = `${date}T12:00:00Z`;

    return {
        id: `txn-${id}`,
        type: "transfer",
        fromAccountId,
        toAccountId,
        amountMinor,
        currency: "AUD",
        date,
        description,
        createdAt: timestamp,
        updatedAt: timestamp,
    };
}

const EVERYDAY = "account-everyday";
const SAVINGS = "account-savings";
const CASH = "account-cash";

export const mockTransactions: readonly Transaction[] = [
    // Income
    createIncome("001", "2026-11-06", EVERYDAY, "income-salary", 240000, "Fortnightly salary"),
    createIncome("002", "2026-11-20", EVERYDAY, "income-salary", 240000, "Fortnightly salary"),
    createIncome("003", "2026-11-14", EVERYDAY, "income-gig-work", 35000, "Weekend gig work"),
    createIncome("004", "2026-11-25", EVERYDAY, "income-freelance", 25000, "Freelance project"),

    // Housing
    createExpense("005", "2026-11-02", EVERYDAY, "expense-housing", 60000, "Fortnightly rent"),
    createExpense("006", "2026-11-16", EVERYDAY, "expense-housing", 60000, "Fortnightly rent"),

    // Groceries
    createExpense("007", "2026-11-03", EVERYDAY, "expense-groceries", 9500, "Weekly groceries"),
    createExpense("008", "2026-11-10", EVERYDAY, "expense-groceries", 8500, "Weekly groceries"),
    createExpense("009", "2026-11-17", EVERYDAY, "expense-groceries", 11000, "Weekly groceries"),
    createExpense("010", "2026-11-24", EVERYDAY, "expense-groceries", 9000, "Weekly groceries"),

    // Transport and fuel
    createExpense("011", "2026-11-05", EVERYDAY, "expense-fuel", 8000, "Fuel refill"),
    createExpense("012", "2026-11-19", EVERYDAY, "expense-fuel", 7500, "Fuel refill"),
    createExpense("013", "2026-11-12", CASH, "expense-transport", 2500, "Public transport"),

    // Utilities and obligations
    createExpense("014", "2026-11-08", EVERYDAY, "expense-utilities", 9000, "Electricity bill"),
    createExpense("015", "2026-11-15", EVERYDAY, "expense-utilities", 4000, "Mobile phone bill"),
    createExpense("016", "2026-11-18", EVERYDAY, "expense-insurance", 12000, "Monthly insurance"),

    // Lifestyle
    createExpense("017", "2026-11-07", EVERYDAY, "expense-dining", 6500, "Dinner with friends"),
    createExpense("018", "2026-11-21", EVERYDAY, "expense-dining", 4500, "Weekend dining"),
    createExpense("019", "2026-11-09", EVERYDAY, "expense-subscriptions", 3000, "Monthly subscriptions"),
    createExpense("020", "2026-11-22", EVERYDAY, "expense-shopping", 15000, "Clothing"),
    createExpense("021", "2026-11-26", EVERYDAY, "expense-entertainment", 4500, "Cinema and activities"),
    createExpense("022", "2026-11-28", CASH, "expense-personal-care", 3500, "Haircut"),

    // Internal transfers
    createTransfer("023", "2026-11-07", EVERYDAY, SAVINGS, 50000, "Fortnightly savings allocation"),
    createTransfer("024", "2026-11-21", EVERYDAY, SAVINGS, 50000, "Fortnightly savings allocation"),
    createTransfer("025", "2026-11-23", EVERYDAY, CASH, 5000, "Cash withdrawal"),
];