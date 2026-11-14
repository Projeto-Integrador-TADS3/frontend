import {
  endOfMonth,
  format,
  startOfMonth,
  startOfYear,
  subMonths,
} from "date-fns";
import {
  DEFAULT_PROPOSAL_SORT,
  DELIVERABLE_TYPE,
  PROPOSAL_SORT_KEYS,
  PROPOSAL_STAGE_LABELS,
  PROPOSAL_STATUS_LABELS,
  type ProposalFilters,
  type ProposalSort,
} from "@/lib/catalog";

/**
 * URL <-> filter state for the proposals list and the role dashboards.
 *
 * The URL holds the *intent* (e.g. `period=last-3-months`, or `year=2026&month=11`),
 * so links stay meaningful when shared; {@link toApiFilters} resolves it into the
 * concrete `from`/`to`/`year`/`month` the API expects.
 */

export type PeriodPreset =
  | "this-month"
  | "last-month"
  | "last-3-months"
  | "last-6-months"
  | "last-12-months"
  | "this-year"
  | "last-year"
  | "all"
  | "month"
  | "custom";

export const PERIOD_PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "this-month", label: "Este mês" },
  { value: "last-month", label: "Mês anterior" },
  { value: "last-3-months", label: "Últimos 3 meses" },
  { value: "last-6-months", label: "Últimos 6 meses" },
  { value: "last-12-months", label: "Últimos 12 meses" },
  { value: "this-year", label: "Este ano" },
  { value: "last-year", label: "Ano anterior" },
  { value: "all", label: "Todo o período" },
  { value: "month", label: "Mês específico" },
  { value: "custom", label: "Personalizado" },
];

const PERIOD_VALUES = new Set<string>(PERIOD_PRESETS.map((preset) => preset.value));

export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export type FilterField =
  | "period"
  | "client"
  | "user"
  | "status"
  | "stage"
  | "search"
  | "superseded"
  | "laboratory"
  | "certificationBody"
  | "deliverable"
  /** No control in the bar: only set by drill-down links, shown as a removable chip. */
  | "equipment";

export const DASHBOARD_COMMERCIAL_FIELDS: FilterField[] = ["period", "client", "user"];
export const DASHBOARD_ENGINEERING_FIELDS: FilterField[] = ["period", "client"];
export const LIST_FIELDS: FilterField[] = [
  "period",
  "client",
  "user",
  "status",
  "stage",
  "search",
  "superseded",
  "laboratory",
  "certificationBody",
  "deliverable",
  "equipment",
];

export interface ProposalFilterState {
  period: PeriodPreset;
  /** yyyy-MM-dd, only for `custom`. */
  from?: string;
  to?: string;
  /** Only for `month`; `month` undefined = whole year. */
  year?: number;
  month?: number;
  clientId?: string;
  userId?: string;
  /** No UI control; set by drill-downs (e.g. top equipments) and removable as a chip. */
  equipmentId?: string;
  laboratoryId?: string;
  certificationBodyId?: string;
  /** Entregáveis exigidos (a proposta precisa ter todos). */
  deliverable: number[];
  status: number[];
  stage: number[];
  search: string;
  includeSuperseded: boolean;
}

/** Every query-string key owned by the filters (sort / page / view are separate). */
export const FILTER_PARAM_KEYS = [
  "period",
  "from",
  "to",
  "year",
  "month",
  "clientId",
  "userId",
  "equipmentId",
  "laboratoryId",
  "certificationBodyId",
  "deliverable",
  "status",
  "stage",
  "search",
  "includeSuperseded",
] as const;

export const emptyFilterState = (period: PeriodPreset): ProposalFilterState => ({
  period,
  deliverable: [],
  status: [],
  stage: [],
  search: "",
  includeSuperseded: false,
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const readInt = (value: string | null, min: number, max: number) => {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
};

const readDate = (value: string | null) => (value && DATE_RE.test(value) ? value : undefined);

const readIntList = (values: string[], allowed: number[]) =>
  Array.from(
    new Set(
      values
        .map((value) => Number.parseInt(value, 10))
        .filter((value) => allowed.includes(value)),
    ),
  ).sort((a, b) => a - b);

export const parseFilterState = (
  params: URLSearchParams,
  defaultPeriod: PeriodPreset,
): ProposalFilterState => {
  const year = readInt(params.get("year"), 2000, 9999);
  const month = year ? readInt(params.get("month"), 1, 12) : undefined;
  const from = readDate(params.get("from"));
  const to = readDate(params.get("to"));
  const rawPeriod = params.get("period");

  let period: PeriodPreset;
  if (rawPeriod && PERIOD_VALUES.has(rawPeriod)) {
    period = rawPeriod as PeriodPreset;
  } else if (year) {
    period = "month";
  } else if (from || to) {
    period = "custom";
  } else {
    period = defaultPeriod;
  }

  return {
    period,
    from: period === "custom" ? from : undefined,
    to: period === "custom" ? to : undefined,
    year: period === "month" ? year : undefined,
    month: period === "month" ? month : undefined,
    clientId: params.get("clientId") || undefined,
    userId: params.get("userId") || undefined,
    equipmentId: params.get("equipmentId") || undefined,
    laboratoryId: params.get("laboratoryId") || undefined,
    certificationBodyId: params.get("certificationBodyId") || undefined,
    deliverable: readIntList(params.getAll("deliverable"), Object.values(DELIVERABLE_TYPE)),
    status: readIntList(params.getAll("status"), Object.keys(PROPOSAL_STATUS_LABELS).map(Number)),
    stage: readIntList(params.getAll("stage"), Object.keys(PROPOSAL_STAGE_LABELS).map(Number)),
    search: params.get("search") ?? "",
    includeSuperseded: params.get("includeSuperseded") === "true",
  };
};

/** Replaces the filter keys of `params` (in place) with `state`. Other keys are kept. */
export const writeFilterState = (
  params: URLSearchParams,
  state: ProposalFilterState,
  defaultPeriod: PeriodPreset,
) => {
  FILTER_PARAM_KEYS.forEach((key) => params.delete(key));

  if (state.period === "month" && state.year) {
    params.set("year", String(state.year));
    if (state.month) params.set("month", String(state.month));
  } else if (state.period === "custom" && (state.from || state.to)) {
    if (state.from) params.set("from", state.from);
    if (state.to) params.set("to", state.to);
  } else if (state.period !== defaultPeriod) {
    params.set("period", state.period);
  }

  if (state.clientId) params.set("clientId", state.clientId);
  if (state.userId) params.set("userId", state.userId);
  if (state.equipmentId) params.set("equipmentId", state.equipmentId);
  if (state.laboratoryId) params.set("laboratoryId", state.laboratoryId);
  if (state.certificationBodyId) params.set("certificationBodyId", state.certificationBodyId);
  (state.deliverable ?? []).forEach((value) => params.append("deliverable", String(value)));
  state.status.forEach((value) => params.append("status", String(value)));
  state.stage.forEach((value) => params.append("stage", String(value)));
  if (state.search.trim()) params.set("search", state.search.trim());
  if (state.includeSuperseded) params.set("includeSuperseded", "true");

  return params;
};

const day = (date: Date) => format(date, "yyyy-MM-dd");

/** Resolves a period preset into API date params (Brasília days; `to` inclusive). */
export const resolvePeriod = (
  state: Pick<ProposalFilterState, "period" | "from" | "to" | "year" | "month">,
  today: Date = new Date(),
): Pick<ProposalFilters, "from" | "to" | "year" | "month"> => {
  switch (state.period) {
    case "this-month":
      return { from: day(startOfMonth(today)), to: day(today) };
    case "last-month": {
      const previous = subMonths(today, 1);
      return { year: previous.getFullYear(), month: previous.getMonth() + 1 };
    }
    case "last-3-months":
      return { from: day(startOfMonth(subMonths(today, 2))), to: day(today) };
    case "last-6-months":
      return { from: day(startOfMonth(subMonths(today, 5))), to: day(today) };
    case "last-12-months":
      return { from: day(startOfMonth(subMonths(today, 11))), to: day(today) };
    case "this-year":
      return { from: day(startOfYear(today)), to: day(today) };
    case "last-year":
      return { year: today.getFullYear() - 1 };
    case "month":
      return state.year ? { year: state.year, month: state.month } : {};
    case "custom":
      return { from: state.from, to: state.to };
    case "all":
    default:
      return {};
  }
};

/** Builds the API filters, keeping only the fields the screen exposes. */
export const toApiFilters = (
  state: ProposalFilterState,
  fields: FilterField[],
): ProposalFilters => {
  const filters: ProposalFilters = {};
  const has = (field: FilterField) => fields.includes(field);

  if (has("period")) Object.assign(filters, resolvePeriod(state));
  if (has("client") && state.clientId) filters.clientId = state.clientId;
  if (has("user") && state.userId) filters.userId = state.userId;
  if (has("status") && state.status.length) filters.status = state.status;
  if (has("stage") && state.stage.length) filters.stage = state.stage;
  if (has("search") && state.search.trim()) filters.search = state.search.trim();
  if (has("superseded") && state.includeSuperseded) filters.includeSuperseded = true;
  if (has("equipment") && state.equipmentId) filters.equipmentId = state.equipmentId;
  if (has("laboratory") && state.laboratoryId) filters.laboratoryId = state.laboratoryId;
  if (has("certificationBody") && state.certificationBodyId)
    filters.certificationBodyId = state.certificationBodyId;
  if (has("deliverable") && state.deliverable?.length) filters.deliverable = state.deliverable;

  return filters;
};

export const hasActiveFilters = (
  state: ProposalFilterState,
  fields: FilterField[],
  defaultPeriod: PeriodPreset,
) => {
  const has = (field: FilterField) => fields.includes(field);
  return (
    (has("period") && state.period !== defaultPeriod) ||
    (has("client") && Boolean(state.clientId)) ||
    (has("user") && Boolean(state.userId)) ||
    (has("status") && state.status.length > 0) ||
    (has("equipment") && Boolean(state.equipmentId)) ||
    (has("laboratory") && Boolean(state.laboratoryId)) ||
    (has("certificationBody") && Boolean(state.certificationBodyId)) ||
    (has("deliverable") && (state.deliverable?.length ?? 0) > 0) ||
    (has("stage") && state.stage.length > 0) ||
    (has("search") && Boolean(state.search.trim())) ||
    (has("superseded") && state.includeSuperseded)
  );
};

/** Human label for the selected period, e.g. "Novembro de 2026". */
export const describePeriod = (state: ProposalFilterState) => {
  if (state.period === "month") {
    if (!state.year) return "Mês específico";
    return state.month ? `${MONTH_NAMES[state.month - 1]} de ${state.year}` : `Ano de ${state.year}`;
  }
  if (state.period === "custom") {
    const fmt = (value?: string) => (value ? value.split("-").reverse().join("/") : "…");
    return `${fmt(state.from)} a ${fmt(state.to)}`;
  }
  return PERIOD_PRESETS.find((preset) => preset.value === state.period)?.label ?? "";
};

/** "2026-11" -> { year: 2026, month: 11 } */
export const parseMonthKey = (value: string) => {
  const match = /^(\d{4})-(\d{1,2})/.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
};

export const monthKey = (date: Date) => format(date, "yyyy-MM");

/** Last `count` months ending at `today`, oldest first, as { key: "yyyy-MM", label: "nov/26" }. */
export const lastMonths = (count: number, today: Date = new Date()) =>
  Array.from({ length: count }, (_, index) => {
    const date = startOfMonth(subMonths(today, count - 1 - index));
    const label = `${MONTH_NAMES[date.getMonth()].slice(0, 3).toLowerCase()}/${String(
      date.getFullYear(),
    ).slice(2)}`;
    return { key: monthKey(date), label, end: endOfMonth(date) };
  });

// --- Drill-down links ------------------------------------------------------

export interface ProposalListLinkOptions {
  sort?: ProposalSort;
}

/**
 * `/admin/propostas?…` with the given filters (the list's default period is "all").
 * Pass the dashboard's current state merged with the drill-down patch.
 */
export const proposalListHref = (
  patch: Partial<ProposalFilterState>,
  options: ProposalListLinkOptions = {},
) => {
  const state: ProposalFilterState = { ...emptyFilterState("all"), ...patch };
  const params = writeFilterState(new URLSearchParams(), state, "all");
  if (options.sort && options.sort !== DEFAULT_PROPOSAL_SORT) params.set("sort", options.sort);
  const query = params.toString();
  return `/admin/propostas${query ? `?${query}` : ""}`;
};

export const isProposalSort = (value: string | null): value is ProposalSort => {
  if (!value) return false;
  const key = value.startsWith("-") ? value.slice(1) : value;
  return (PROPOSAL_SORT_KEYS as readonly string[]).includes(key);
};
