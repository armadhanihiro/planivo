import { Landmark, PiggyBank, Wallet, Smartphone, CircleEllipsis, type LucideIcon } from "lucide-react";

import Panel from "../ui/Panel";
import SectionHeader from "../ui/SectionHeader";

import { formatMoney } from "../../lib/money";

import type { AccountType } from "../../types/account";
import type { CurrencyCode } from "../../types/money";
import type { AccountOverview } from "../../types/financialOverview";

type AccountsOverviewProps = {
    accounts: readonly AccountOverview[];
    totalBalanceMinor: number;
    currency: CurrencyCode;
};

const ACCOUNT_ICONS: Record<AccountType, LucideIcon> = {
    bank: Landmark,
    savings: PiggyBank,
    cash: Wallet,
    ewallet: Smartphone,
    other: CircleEllipsis,
};

const ACCOUNT_LABELS: Record<AccountType, string> = {
    bank: "Bank account",
    savings: "Savings",
    cash: "Cash",
    ewallet: "Digital wallet",
    other: "Other account",
};

export default function AccountsOverview({ accounts, totalBalanceMinor, currency }: AccountsOverviewProps) {
    const accountCountLabel = `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`;

    return (
        <Panel labelledBy="accounts-heading">
            <SectionHeader
                id="accounts-heading"
                title="Your accounts"
                description="Where your money is held"
                action={
                    <span className="text-caption text-muted">
                        {accountCountLabel}
                    </span>
                }
            />

            {accounts.length === 0 ? (
                <div className="flex min-h-40 flex-col items-center justify-center gap-3 py-6 text-center">
                    <div className="flex size-11 items-center justify-center rounded-panel bg-surface-hover text-muted">
                        <Wallet size={21} strokeWidth={1.75} aria-hidden="true"/>
                    </div>

                    <div>
                        <p className="text-body font-medium">
                            No accounts yet
                        </p>

                        <p className="mt-1 text-caption text-muted">
                            Your account balances will appear here.
                        </p>
                    </div>
                </div>
            ) : (
                <ul className="divide-y divide-border">
                    {accounts.map(({ account, balance }) => {
                        const Icon = ACCOUNT_ICONS[account.type];
                        const balanceColor = balance.balanceMinor < 0 ? "text-negative" : "text-foreground";

                        return (
                            <li key={account.id} className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-hover text-muted">
                                        <Icon size={19} strokeWidth={1.75} aria-hidden="true"/>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="break-words text-body font-medium text-foreground">
                                            {account.name}
                                        </p>

                                        <p className="mt-0.5 text-caption text-muted">
                                            {ACCOUNT_LABELS[account.type]}

                                            {account.isArchived && (
                                                <span>
                                                    {" · Archived"}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <p className={`shrink-0 text-right text-body font-semibold tabular-nums ${balanceColor}`}>
                                    {formatMoney(balance.balanceMinor, balance.currency)}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="text-body text-muted">
                    Total balance
                </p>

                <p
                    className={`
                        break-words text-lg font-semibold
                        tracking-tight tabular-nums
                        ${totalBalanceMinor < 0 ? "text-negative" : "text-foreground"}
                    `}
                >
                    {formatMoney(totalBalanceMinor, currency)}
                </p>
            </div>
        </Panel>
    );
}