import { describe, expect, it } from "vitest";
import { rangeFromPreset } from "@/lib/analytics-range";

describe("rangeFromPreset", () => {
  const today = new Date(2026, 11, 1, 15, 0, 0);

  it("todo o período não manda datas", () => {
    expect(rangeFromPreset("all", today)).toEqual({});
  });

  it("últimos 30 dias inclui hoje", () => {
    expect(rangeFromPreset("30d", today)).toEqual({ from: "2026-11-02", to: "2026-12-01" });
  });

  it("12 meses começa no primeiro dia do mês, 11 meses atrás", () => {
    expect(rangeFromPreset("12m", today)).toEqual({ from: "2026-01-01", to: "2026-12-01" });
  });

  it("ano atual começa em 1º de janeiro", () => {
    expect(rangeFromPreset("year", today)).toEqual({ from: "2026-01-01", to: "2026-12-01" });
  });
});
