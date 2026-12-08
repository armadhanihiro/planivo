import { Plus } from "lucide-react";
import { NavLink } from "react-router-dom";

import { primaryNavigation, secondaryNavigation, addTransactionPath, type NavigationItem } from "../../config/navigation";

function MobileNavLink({ item }: { item: NavigationItem }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.path}
            end={item.path === "/"}
            aria-label={item.label}
            className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center
                justify-center gap-1.5 rounded-control px-1 py-2
                text-[10px] font-medium transition-colors ${
                    isActive
                        ? "text-primary"
                        : "text-muted hover:text-foreground"
                }`
            }
        >
            <Icon size={21} strokeWidth={1.75} aria-hidden="true"/>

            <span>{item.mobileLabel}</span>
        </NavLink>
    );
}

export default function BottomNav() {
    return (
        <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
        >
            <div className="mx-auto flex max-w-lg items-end justify-around">

                {primaryNavigation.slice(0, 2).map((item) => (
                    <MobileNavLink key={item.path} item={item}
                    />
                ))}

                {/* Primary action */}
                <NavLink
                    to={addTransactionPath}
                    aria-label="Add transaction"
                    className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-control px-1 pb-2 text-primary"
                >
                    <span className="flex size-11 items-center justify-center rounded-panel bg-primary text-primary-foreground transition-colors hover:bg-primary-hover">
                        <Plus size={23} strokeWidth={1.8} aria-hidden="true"/>
                    </span>

                    <span className="text-[10px] font-medium">
                        Add
                    </span>
                </NavLink>

                {primaryNavigation.slice(2).map((item) => (
                    <MobileNavLink key={item.path} item={item}/>
                ))}

                {secondaryNavigation.map((item) => (
                    <MobileNavLink key={item.path} item={item}/>
                ))}

            </div>
        </nav>
    );
}