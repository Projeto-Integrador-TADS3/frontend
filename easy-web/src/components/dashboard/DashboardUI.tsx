import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, ChevronRight, Inbox, Minus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeltaInfo } from "@/lib/dashboard-metrics";
import { cn } from "@/lib/utils";

export const thClass =
  "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap";
export const tdClass = "px-4 py-3 align-middle";

// --- Panel -----------------------------------------------------------------

interface PanelProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Remove body padding (tables that bleed to the edges). */
  flush?: boolean;
}

export const Panel = ({ title, description, action, children, className, flush }: PanelProps) => (
  <section className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card", className)}>
    <header className="flex flex-wrap items-start justify-between gap-2 px-5 pb-3 pt-5">
      <div className="min-w-0">
        <h3 className="font-heading text-base font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
    <div className={cn("min-w-0 flex-1", flush ? "pb-2" : "px-5 pb-5")}>{children}</div>
  </section>
);

export const PanelLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
  >
    {children}
    <ChevronRight className="h-3.5 w-3.5" />
  </Link>
);

// --- KPI -------------------------------------------------------------------

export const DeltaBadge = ({ delta }: { delta: DeltaInfo }) => {
  const Icon =
    delta.direction === "up" ? ArrowUpRight : delta.direction === "down" ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
        delta.direction === "flat"
          ? "bg-slate-100 text-slate-600"
          : delta.favorable
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-600",
      )}
      title="Comparado ao período anterior de mesmo tamanho"
    >
      <Icon className="h-3 w-3" />
      {delta.label}
    </span>
  );
};

export type KpiTone = "default" | "danger" | "warning";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon: ComponentType<{ className?: string }>;
  iconClass?: string;
  hint?: ReactNode;
  delta?: DeltaInfo | null;
  tone?: KpiTone;
  to?: string;
}

export const KpiCard = ({
  label,
  value,
  icon: Icon,
  iconClass = "bg-slate-100 text-slate-700",
  hint,
  delta,
  tone = "default",
  to,
}: KpiCardProps) => {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg",
            tone === "danger" ? "bg-red-100 text-red-600" : tone === "warning" ? "bg-amber-100 text-amber-700" : iconClass,
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>
        {delta && <DeltaBadge delta={delta} />}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 font-heading text-2xl font-bold tabular-nums tracking-tight",
          tone === "danger" && "text-red-600",
          tone === "warning" && "text-amber-700",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
      {to && (
        <ChevronRight className="absolute bottom-4 right-4 h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </>
  );

  const className = cn(
    "group relative block rounded-xl border bg-card p-5 transition-all",
    tone === "danger" ? "border-red-200 bg-red-50/40" : tone === "warning" ? "border-amber-200 bg-amber-50/40" : "border-border",
    to && "hover:-translate-y-px hover:border-foreground/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  );

  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
};

export const KpiGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="rounded-xl border border-border bg-card p-5">
        <Skeleton className="h-9 w-9 rounded-lg" />
        <Skeleton className="mt-4 h-3 w-24" />
        <Skeleton className="mt-2 h-7 w-32" />
        <Skeleton className="mt-2 h-3 w-40" />
      </div>
    ))}
  </div>
);

export const PanelSkeleton = ({ className, rows = 5 }: { className?: string; rows?: number }) => (
  <div className={cn("rounded-xl border border-border bg-card p-5", className)}>
    <Skeleton className="h-4 w-40" />
    <Skeleton className="mt-2 h-3 w-56" />
    <div className="mt-5 space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-8 w-full" />
      ))}
    </div>
  </div>
);

// --- Empty state -----------------------------------------------------------

export const EmptyState = ({
  title,
  description,
  icon: Icon = Inbox,
  className,
}: {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  className?: string;
}) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-4 py-10 text-center",
      className,
    )}
  >
    <Icon className="h-6 w-6 text-muted-foreground" />
    <p className="mt-2 text-sm font-medium">{title}</p>
    {description && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</p>}
  </div>
);

// --- Distribution ----------------------------------------------------------

export interface DistributionItem {
  key: number | string;
  label: string;
  count: number;
  color: string;
  to?: string;
}

/** Horizontal share bars; each row links to the filtered list when `to` is set. */
export const DistributionBars = ({ items }: { items: DistributionItem[] }) => {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return <EmptyState title="Sem propostas no período" />;
  }

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const share = total ? (item.count / total) * 100 : 0;
        const content = (
          <>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </span>
              <span className="tabular-nums text-muted-foreground">
                <span className="font-semibold text-foreground">{item.count}</span>
                <span className="ml-1.5 text-xs">
                  {share.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
                </span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-accent">
              <div
                className="h-2 rounded-full transition-[width]"
                style={{ width: `${Math.max(share, item.count ? 2 : 0)}%`, backgroundColor: item.color }}
              />
            </div>
          </>
        );

        return (
          <li key={item.key}>
            {item.to ? (
              <Link
                to={item.to}
                className="block rounded-lg px-2 py-2 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {content}
              </Link>
            ) : (
              <div className="px-2 py-2">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

// --- Charts ----------------------------------------------------------------

interface TooltipEntry {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  dataKey?: string | number | ((obj: unknown) => unknown);
}

interface ChartTooltipCardProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  /** Per-dataKey value formatter; defaults to pt-BR number. */
  formatters?: Record<string, (value: number) => string>;
  footer?: string;
}

/** Recharts tooltip content in the app's card style. */
export const ChartTooltipCard = ({ active, payload, label, formatters = {}, footer }: ChartTooltipCardProps) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-[160px] rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-semibold">{label}</p>
      <ul className="space-y-1">
        {payload.map((entry) => {
          const key = typeof entry.dataKey === "string" ? entry.dataKey : String(entry.name);
          const numeric = Number(Array.isArray(entry.value) ? entry.value[0] : entry.value ?? 0);
          const formatter = formatters[key];
          return (
            <li key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="font-semibold tabular-nums">
                {formatter ? formatter(numeric) : numeric.toLocaleString("pt-BR")}
              </span>
            </li>
          );
        })}
      </ul>
      {footer && <p className="mt-2 border-t border-border pt-1.5 text-[10px] text-muted-foreground">{footer}</p>}
    </div>
  );
};

export const ChartLegend = ({ items }: { items: { label: string; color: string; line?: boolean }[] }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
    {items.map((item) => (
      <span key={item.label} className="flex items-center gap-1.5">
        {item.line ? (
          <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: item.color }} />
        ) : (
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
        )}
        {item.label}
      </span>
    ))}
  </div>
);

// --- Misc ------------------------------------------------------------------

export const ErrorBanner = ({ error, fallback }: { error: unknown; fallback: string }) =>
  error ? (
    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
      {error instanceof Error ? error.message : fallback}
    </p>
  ) : null;

/** Thin inline bar used inside table cells (e.g. conversion rate). */
export const InlineBar = ({ value, color = "#10b981" }: { value: number; color?: string }) => (
  <div className="h-1.5 w-16 rounded-full bg-accent">
    <div
      className="h-1.5 rounded-full"
      style={{ width: `${Math.min(Math.max(value, 0), 100)}%`, backgroundColor: color }}
    />
  </div>
);
