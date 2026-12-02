import { describe, expect, it } from "vitest";
import {
  clampWeight,
  computeBasePrice,
  computeFinalPrice,
  computeTotalHours,
  isNonNegativeAmount,
  validateRoleHour,
} from "@/lib/service-pricing";

describe("preço composto do serviço", () => {
  it("soma horas × valor/hora no preço-base", () => {
    const items = [
      { hours: 10, hourlyRate: 150 },
      { hours: 2.5, hourlyRate: 80.1 },
    ];
    expect(computeBasePrice(items)).toBe(1700.25);
    expect(computeTotalHours(items)).toBe(12.5);
    expect(computeBasePrice([])).toBe(0);
  });

  it("pondera financeiro e comercial pelo peso", () => {
    expect(computeFinalPrice(1000, 2000, 100)).toBe(2000);
    expect(computeFinalPrice(1000, 2000, 0)).toBe(1000);
    expect(computeFinalPrice(1000, 2000, 25)).toBe(1250);
    expect(computeFinalPrice(100, 200, 33.33)).toBe(133.33);
  });

  it("limita o peso entre 0 e 100", () => {
    expect(clampWeight(-5)).toBe(0);
    expect(clampWeight(150)).toBe(100);
    expect(clampWeight(Number.NaN)).toBe(100);
  });

  it("valida lançamentos de horas e valores não-negativos", () => {
    expect(validateRoleHour({ role: "", hours: "1", hourlyRate: "10" })).not.toBeNull();
    expect(validateRoleHour({ role: "Técnico", hours: "0", hourlyRate: "10" })).not.toBeNull();
    expect(validateRoleHour({ role: "Técnico", hours: "2", hourlyRate: "-1" })).not.toBeNull();
    expect(validateRoleHour({ role: "Técnico", hours: "2", hourlyRate: "0" })).toBeNull();
    expect(isNonNegativeAmount("0")).toBe(true);
    expect(isNonNegativeAmount("-0.01")).toBe(false);
    expect(isNonNegativeAmount("")).toBe(false);
  });
});
