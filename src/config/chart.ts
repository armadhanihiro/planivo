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

export const SPENDING_CHART_COLORS = {
    other: "var(--planivo-unclassified)",
    surface: "var(--planivo-surface)",
    foreground: "var(--planivo-foreground)",
    muted: "var(--planivo-muted)",
    border: "var(--planivo-border)",
} as const;

export const SPENDING_CHART_CONFIG = {
    innerRadius: "65%",
    outerRadius: "88%",
    paddingAngle: 1.5,
    startAngle: 90,
    endAngle: -270,
    strokeWidth: 2,
    animationDuration: 250,
    height: {
        compact: 220,
        default: 260,
        expanded: 280,
    },
    margin: {
        top: 8,
        right: 8,
        bottom: 8,
        left: 8,
    },
} as const;
