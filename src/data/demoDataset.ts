import type { FinancialDataset } from "../types/dataset";

import { mockAccounts } from "./mockAccounts";
import { mockTransactions } from "./mockTransactions";
import { defaultCategories } from "./defaultCategories";

export const DEMO_REFERENCE_DATE = "2026-11-30";

export const demoDataset: FinancialDataset = {
    accounts: mockAccounts,
    categories: defaultCategories,
    transactions: mockTransactions,
};