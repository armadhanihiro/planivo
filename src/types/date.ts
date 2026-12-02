export type DateRange = {
    startDate: string;
    endDate: string;
};

export type CalendarPeriod =
    | "today"
    | "week"
    | "month"
    | "year";

export type FinancialPeriod =
    | CalendarPeriod
    | "all"
    | "custom";

export type PeriodSelection =
    | {
        type: CalendarPeriod | "all";
    }
    | {
        type: "custom";
        range: DateRange;
    };