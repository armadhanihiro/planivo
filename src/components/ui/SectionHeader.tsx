import type { ReactNode } from "react";

type SectionHeaderProps = {
    id?: string;
    title: string;
    description?: string;
    action?: ReactNode;
};

export default function SectionHeader({ id, title, description, action }: SectionHeaderProps) {
    return (
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
                <h2 id={id} className="text-section text-foreground">
                    {title}
                </h2>

                {description && (
                    <p className="mt-1 text-caption text-muted">
                        {description}
                    </p>
                )}
            </div>

            {action && (
                <div className="shrink-0">
                    {action}
                </div>
            )}
        </header>
    );
}