import { LayoutDashboard, ArrowLeftRight, ChartNoAxesCombined, Settings, type LucideIcon } from "lucide-react";

export type NavigationItem = {
    label: string;
    mobileLabel: string;
    path: string;
    icon: LucideIcon;
};

export const primaryNavigation: readonly NavigationItem[] = [
    {
        label: "Overview",
        mobileLabel: "Home",
        path: "/",
        icon: LayoutDashboard,
    },
    {
        label: "Transactions",
        mobileLabel: "Activity",
        path: "/activity",
        icon: ArrowLeftRight,
    },
    {
        label: "Analytics",
        mobileLabel: "Analytics",
        path: "/analytics",
        icon: ChartNoAxesCombined,
    },
];

export const secondaryNavigation: readonly NavigationItem[] = [
    {
        label: "Settings",
        mobileLabel: "Settings",
        path: "/settings",
        icon: Settings,
    },
];

export const addTransactionPath = "/add";