export interface DeltaInfo {
  /** e.g. "+12,5%" or "-3,2 p.p." */
  label: string;
  direction: "up" | "down" | "flat";
  /** Whether the change is good news (drives the color). */
  favorable: boolean;
}

interface DeltaOptions {
  /** "percent": relative change; "points": absolute difference (for rates already in %). */
  mode?: "percent" | "points";
  /** Lower is better (e.g. days to decision). */
  invert?: boolean;
}

const fmt = (value: number) =>
  Math.abs(value).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Change vs the previous period. Null when there is nothing meaningful to compare. */
export const computeDelta = (
  current: number | null | undefined,
  previous: number | null | undefined,
  { mode = "percent", invert = false }: DeltaOptions = {},
): DeltaInfo | null => {
  if (typeof current !== "number" || typeof previous !== "number") return null;

  let change: number;
  if (mode === "points") {
    change = current - previous;
  } else {
    if (previous === 0) return null;
    change = ((current - previous) / Math.abs(previous)) * 100;
  }

  const rounded = Math.round(change * 10) / 10;
  const direction = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  const unit = mode === "points" ? " p.p." : "%";

  return {
    label: `${sign}${fmt(rounded)}${unit}`,
    direction,
    favorable: direction === "flat" ? true : (direction === "up") !== invert,
  };
};

/** Days-open color scale for follow-ups: ≤7 neutral, 8–15 amber, >15 red. */
export const daysOpenClass = (days: number) => {
  if (days > 15) return "bg-red-100 text-red-700";
  if (days > 7) return "bg-amber-100 text-amber-700";
  return "bg-slate-100 text-slate-600";
};

export const STATUS_COLORS: Record<number, string> = {
  1: "#f59e0b",
  2: "#10b981",
  3: "#ef4444",
};

export const STAGE_COLORS: Record<number, string> = {
  1: "#64748b",
  2: "#f59e0b",
  3: "#2563eb",
  4: "#10b981",
};

export const CHART_COLORS = {
  issued: "#f59e0b",
  approved: "#10b981",
  rejected: "#ef4444",
  value: "#2563eb",
  engineer: "#1d4ed8",
  technician: "#93c5fd",
  grid: "hsl(var(--border))",
  axis: "hsl(var(--muted-foreground))",
};
