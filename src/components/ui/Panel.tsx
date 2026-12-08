import type { ReactNode } from "react";

type PanelProps = {
    children: ReactNode;
    className?: string;
    labelledBy?: string;
};

export default function Panel({ children, className = "", labelledBy }: PanelProps) {
    return (
        <section aria-labelledby={labelledBy} className={`min-w-0 rounded-panel border border-border bg-surface p-5 shadow-panel transition-colors sm:p-6 ${className}`}>
            {children}
        </section>
    );
}