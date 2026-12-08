import { Plus, Wallet } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

import { primaryNavigation, secondaryNavigation, addTransactionPath, type NavigationItem } from "../../config/navigation";

function SidebarLink({ item }: { item: NavigationItem }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
                `flex items-center gap-3 rounded-control px-3 py-2.5
                text-sm font-medium transition-colors ${
                    isActive
                        ? "bg-primary-soft text-primary"
                        : "text-muted hover:bg-surface-hover hover:text-foreground"
                }`
            }
        >
            <Icon size={19} strokeWidth={1.75} aria-hidden="true"/>

            <span>{item.label}</span>
        </NavLink>
    );
}

export default function Sidebar() {
    return (
        <aside className="hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface px-4 py-6 md:flex">
            {/* Brand */}
            <Link
                to="/"
                aria-label="Planivo home"
                className="mb-8 flex items-center gap-3 rounded-control px-2"
            >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-panel bg-primary text-primary-foreground">
                    <Wallet size={21} strokeWidth={1.75} aria-hidden="true"/>
                </div>

                <div>
                    <p className="text-xl font-semibold tracking-tight">
                        Planivo
                    </p>

                    <p className="text-caption text-muted">
                        Personal finance
                    </p>
                </div>
            </Link>

            {/* Primary action */}
            <Link
                to={addTransactionPath}
                className="
                    mb-8 flex items-center justify-center gap-2
                    rounded-control bg-primary px-3 py-3
                    text-sm font-medium text-primary-foreground
                    transition-colors hover:bg-primary-hover
                "
            >
                <Plus size={18} aria-hidden="true" />
                Add transaction
            </Link>

            {/* Main navigation */}
            <nav aria-label="Main navigation">
                <p className="mb-3 px-3 text-[11px] font-medium tracking-wider text-muted uppercase">
                    Workspace
                </p>

                <div className="flex flex-col gap-1">
                    {primaryNavigation.map((item) => (
                        <SidebarLink key={item.path} item={item}/>
                    ))}
                </div>
            </nav>

            {/* Bottom navigation */}
            <div className="mt-auto pt-8">
                <nav aria-label="Settings navigation" className="border-t border-border pt-4">
                    {secondaryNavigation.map((item) => (
                        <SidebarLink key={item.path} item={item}/>
                    ))}
                </nav>

                <p className="mt-6 px-3 text-caption text-subtle">
                    Planivo &copy; 2026
                </p>
            </div>
        </aside>
    );
}