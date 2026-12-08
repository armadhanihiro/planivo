import { useMemo, useState } from "react";

import DashboardHeader, {
    type DashboardPeriod,
} from "../components/dashboard/DashboardHeader";

import BalanceOverview from "../components/dashboard/BalanceOverview";
import AccountsOverview from "../components/dashboard/AccountsOverview";
import SpendingBreakdown from "../components/dashboard/SpendingBreakdown";
import TransactionActivity from "../components/dashboard/TransactionActivity";

import { demoDataset, DEMO_REFERENCE_DATE } from "../data/demoDataset";
import { getFinancialOverview } from "../services/financialService";
import type { PeriodSelection } from "../types/date";

export default function Dashboard() {
    const [period, setPeriod] = useState<DashboardPeriod>("month");

    const overview = useMemo(() => {
        const selection: PeriodSelection = { type: period };

        return getFinancialOverview(demoDataset, selection, DEMO_REFERENCE_DATE);
    }, [period]);

    return (
        <div className="space-y-6">
            <DashboardHeader period={period} onPeriodChange={setPeriod}/>

            <BalanceOverview overview={overview}/>

            <div className="grid items-start gap-6 xl:grid-cols-2">
                <AccountsOverview
                    accounts={overview.accounts}
                    totalBalanceMinor={overview.totalBalanceMinor}
                    currency={overview.currency}
                />

                <SpendingBreakdown analytics={overview.expenseAnalytics}/>
            </div>

            <TransactionActivity cashFlow={overview.cashFlow}/>

            <footer className="border-t border-border pt-4">
                <p className="text-caption text-muted">
                    Demo data. All balances and financial
                    summaries are calculated from sample
                    accounts and transactions.
                </p>
            </footer>
        </div>
    );
}