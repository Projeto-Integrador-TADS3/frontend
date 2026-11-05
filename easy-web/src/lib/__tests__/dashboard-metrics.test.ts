import { describe, expect, it } from "vitest";
import { computeDelta, daysOpenClass } from "@/lib/dashboard-metrics";

describe("computeDelta", () => {
  it("calcula a variação percentual contra o período anterior", () => {
    expect(computeDelta(150, 100)).toEqual({ label: "+50%", direction: "up", favorable: true });
    expect(computeDelta(75, 100)).toMatchObject({ label: "-25%", direction: "down", favorable: false });
  });

  it("usa pontos percentuais para taxas", () => {
    expect(computeDelta(62.5, 50, { mode: "points" })).toMatchObject({ label: "+12,5 p.p.", direction: "up" });
  });

  it("inverte a leitura quando menor é melhor (ex.: dias até a decisão)", () => {
    expect(computeDelta(5, 10, { invert: true })).toMatchObject({ direction: "down", favorable: true });
  });

  it("não compara sem base (anterior zero ou ausente)", () => {
    expect(computeDelta(10, 0)).toBeNull();
    expect(computeDelta(10, undefined)).toBeNull();
    expect(computeDelta(undefined, 10)).toBeNull();
  });
});

describe("daysOpenClass", () => {
  it("escala de cor dos follow-ups", () => {
    expect(daysOpenClass(3)).toContain("slate");
    expect(daysOpenClass(10)).toContain("amber");
    expect(daysOpenClass(30)).toContain("red");
  });
});
