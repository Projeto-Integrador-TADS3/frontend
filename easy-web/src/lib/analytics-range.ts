import type { AnalyticsRange } from "@/lib/catalog";

export type RangePreset = "30d" | "90d" | "12m" | "year" | "all";

export const RANGE_OPTIONS: { value: RangePreset; label: string }[] = [
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "12m", label: "Últimos 12 meses" },
  { value: "year", label: "Ano atual" },
  { value: "all", label: "Todo o período" },
];

const isoDay = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

/** Converte o atalho de período em datas (dia local, inclusivas) para a API. */
export const rangeFromPreset = (preset: RangePreset, today = new Date()): AnalyticsRange => {
  if (preset === "all") return {};
  const from = new Date(today);
  if (preset === "30d") from.setDate(from.getDate() - 29);
  if (preset === "90d") from.setDate(from.getDate() - 89);
  if (preset === "12m") {
    from.setMonth(from.getMonth() - 11);
    from.setDate(1);
  }
  if (preset === "year") {
    from.setMonth(0);
    from.setDate(1);
  }
  return { from: isoDay(from), to: isoDay(today) };
};

