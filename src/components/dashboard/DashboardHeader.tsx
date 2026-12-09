import { CalendarDays } from "lucide-react";

export type DashboardPeriod =
    | "today"
    | "week"
    | "month"
    | "all";

type DashboardHeaderProps = {
    period: DashboardPeriod;
    onPeriodChange: (period: DashboardPeriod) => void;
};

const PERIOD_OPTIONS: { value: DashboardPeriod; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This week" },
    { value: "month", label: "This month" },
    { value: "all", label: "All time" },
];

export default function DashboardHeader({ period, onPeriodChange }: DashboardHeaderProps) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-page-title text-foreground">
                    Overview
                </h1>

                <p className="mt-1 text-body text-muted">
                    Understand where your money stands.
                </p>
            </div>

            <div className="relative w-full sm:w-auto">
                <CalendarDays size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"/>

                <select
                    id="dashboard-reporting-period"
                    name="reportingPeriod"
                    aria-label="Reporting period"
                    value={period}
                    onChange={(event) => onPeriodChange(event.target.value as DashboardPeriod)}
                    className="
                        min-h-10 w-full cursor-pointer
                        rounded-control border border-border
                        bg-surface py-2 pr-4 pl-9
                        text-body font-medium text-foreground
                        transition-colors
                        hover:border-border-strong
                        sm:min-w-40
                    "
                >
                    {PERIOD_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
        </header>
    );
}