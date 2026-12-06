import { useMemo, useState } from "react";

import {
    Wallet,
    ArrowDownLeft,
    ArrowUpRight,
    Activity,
    Percent,
    Landmark,
    PiggyBank,
} from "lucide-react";

import SummaryCard from "../components/dashboard/SummaryCard";
import {demoDataset, DEMO_REFERENCE_DATE } from "../data/demoDataset";
import { getFinancialOverview } from "../services/financialService";
import { formatMoney } from "../lib/money";
import type { PeriodSelection } from "../types/date";

type DashboardPeriod = "today" | "week" | "month" | "all";

const PERIOD_OPTIONS: { value: DashboardPeriod; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "all", label: "All Time" },
];

const CLASSIFICATION_LABELS = {
    needs: "Needs",
    wants: "Wants",
    obligations: "Obligations",
    unclassified: "Unclassified",
};

const CLASSIFICATION_COLORS = {
    needs: "bg-emerald-500",
    wants: "bg-blue-500",
    obligations: "bg-amber-500",
    unclassified: "bg-slate-400",
};

export default function Dashboard() {
    const [period, setPeriod] = useState<DashboardPeriod>("month");
    const overview = useMemo(() => {
        const selection: PeriodSelection = { type: period };

        return getFinancialOverview(
            demoDataset,
            selection,
            DEMO_REFERENCE_DATE
        );
    }, [period]);

    const { cashFlow, expenseAnalytics, accounts, totalBalanceMinor, currency } = overview;
    const cashFlowRate = cashFlow.cashFlowRate === null ? "N/A" : `${cashFlow.cashFlowRate.toFixed(2)}%`;

    return (
        <div className="space-y-6">
            {/* Page header */}
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Overview
                    </h1>

                    <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                        Understand where your money stands.
                    </p>
                </div>

                <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
                    {PERIOD_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={period === option.value}
                            onClick={() => setPeriod(option.value)}
                            className={`
                                rounded-lg px-3 py-2 text-xs
                                font-medium transition-colors
                                ${
                                    period === option.value
                                        ? "bg-emerald-600 text-white"
                                        : "text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                                }
                            `}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Total balance */}
            <section className="rounded-2xl bg-emerald-950 p-6 text-white sm:p-8">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-emerald-200">
                            Total balance
                        </p>

                        <h2 className="mt-3 break-words text-3xl font-bold tracking-tight sm:text-4xl">
                            {formatMoney(
                                totalBalanceMinor,
                                currency
                            )}
                        </h2>

                        <p className="mt-3 text-sm text-emerald-200">
                            Across {accounts.length} accounts
                        </p>
                    </div>

                    <div className="rounded-xl bg-white/10 p-3">
                        <Wallet size={24} />
                    </div>
                </div>

                <p className="mt-6 text-xs text-emerald-200/70">
                    Balance as of 30 November 2026
                </p>
            </section>

            {/* Financial summary */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Income"
                    value={formatMoney(
                        cashFlow.incomeMinor,
                        currency
                    )}
                    description={`${cashFlow.incomeCount} income transactions`}
                    icon={ArrowDownLeft}
                />

                <SummaryCard
                    title="Total Expenses"
                    value={formatMoney(
                        cashFlow.expenseMinor,
                        currency
                    )}
                    description={`${cashFlow.expenseCount} expense transactions`}
                    icon={ArrowUpRight}
                />

                <SummaryCard
                    title="Net Cash Flow"
                    value={formatMoney(
                        cashFlow.netCashFlowMinor,
                        currency
                    )}
                    description="Income minus expenses"
                    icon={Activity}
                    accent={cashFlow.status === "positive"}
                />

                <SummaryCard
                    title="Cash Flow Rate"
                    value={cashFlowRate}
                    description="Net cash flow relative to income"
                    icon={Percent}
                />
            </section>

            {/* Accounts and spending */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Account balances */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-5">
                        <h2 className="font-semibold">
                            Accounts
                        </h2>

                        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                            Your account balances
                        </p>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {accounts.map(({ account, balance }) => {
                            const Icon = account.type === "savings" ? PiggyBank : account.type === "bank" ? Landmark : Wallet;

                            return (
                                <div key={account.id} className="flex items-center justify-between gap-3 py-4">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="shrink-0 rounded-xl bg-slate-100 p-3 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                                            <Icon size={18} />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">
                                                {account.name}
                                            </p>

                                            <p className="mt-1 text-xs capitalize text-slate-500 dark:text-zinc-400">
                                                {account.type}
                                                {account.isArchived
                                                    ? " · Archived"
                                                    : ""}
                                            </p>
                                        </div>
                                    </div>

                                    <p className="shrink-0 text-sm font-semibold tabular-nums">
                                        {formatMoney(
                                            balance.balanceMinor,
                                            currency
                                        )}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Expense classification */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-5">
                        <h2 className="font-semibold">
                            Spending Breakdown
                        </h2>

                        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                            Understand how you allocate your money
                        </p>
                    </div>

                    {expenseAnalytics.totalExpenseMinor === 0 ? (
                        <div className="flex min-h-48 items-center justify-center">
                            <p className="text-sm text-slate-500 dark:text-zinc-400">
                                No expenses in this period.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                                {expenseAnalytics.classificationBreakdown.map(
                                    (item) => {
                                        const percentage = item.amountMinor / expenseAnalytics.totalExpenseMinor * 100;

                                        return (
                                            <div
                                                key={item.classification}
                                                className={CLASSIFICATION_COLORS[item.classification]}
                                                style={{width: `${percentage}%`,}}
                                            />
                                        );
                                    }
                                )}
                            </div>

                            {expenseAnalytics.classificationBreakdown.map(
                                (item) => {
                                    const percentage = item.amountMinor / expenseAnalytics.totalExpenseMinor * 100;

                                    return (
                                        <div key={item.classification} className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <span className={`h-2.5 w-2.5 rounded-full ${CLASSIFICATION_COLORS[item.classification]}`}/>

                                                <div>
                                                    <p className="text-sm font-medium">
                                                        {
                                                            CLASSIFICATION_LABELS[item.classification]
                                                        }
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                                                        {percentage.toFixed(1)}%
                                                    </p>
                                                </div>
                                            </div>

                                            <p className="text-sm font-semibold tabular-nums">
                                                {formatMoney(
                                                    item.amountMinor,
                                                    currency
                                                )}
                                            </p>
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    )}
                </section>
            </div>

            {/* Transaction activity */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="font-semibold">
                    Transaction Activity
                </h2>

                <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
                    {[
                        {
                            label: "Transactions",
                            value: cashFlow.transactionCount,
                        },
                        {
                            label: "Income",
                            value: cashFlow.incomeCount,
                        },
                        {
                            label: "Expenses",
                            value: cashFlow.expenseCount,
                        },
                        {
                            label: "Transfers",
                            value: cashFlow.transferCount,
                        },
                    ].map((item) => (
                        <div key={item.label}>
                            <p className="text-xs text-slate-500 dark:text-zinc-400">
                                {item.label}
                            </p>

                            <p className="mt-2 text-2xl font-semibold tabular-nums">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Demo notice */}
            <footer className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-zinc-700">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                    You are viewing demo financial data for
                    November 2026. All balances and summaries
                    are calculated from sample accounts and
                    transactions.
                </p>
            </footer>
        </div>
    );
}