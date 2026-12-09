export const CHART_COLORS = {
    income: "var(--planivo-chart-income)",
    expense: "var(--planivo-chart-expense)",
    net: "var(--planivo-chart-net)",
    grid: "var(--planivo-chart-grid)",
    axis: "var(--planivo-chart-axis)",
    cursor: "var(--planivo-chart-cursor)",
    tooltip: "var(--planivo-chart-tooltip)",
    tooltipBorder: "var(--planivo-chart-tooltip-border)",
    positive: "var(--planivo-positive)",
    negative: "var(--planivo-negative)",
    neutral: "var(--planivo-foreground)",
} as const;

export const CHART_CONFIG = {
    axisFontSize: 11,
    gridDashArray: "3 3",
    barRadius: 3,
    maxBarSize: 28,
    barGap: 3,
    barCategoryGap: "20%",
    animationDuration: 250,
    height: {
        compact: 220,
        default: 280,
        expanded: 340,
    },
    margin: {
        top: 12,
        right: 8,
        bottom: 4,
        left: 0,
    },
} as const;