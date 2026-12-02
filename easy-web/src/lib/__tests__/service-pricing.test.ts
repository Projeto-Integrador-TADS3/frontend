import { describe, expect, it } from "vitest";
import {
  computeBasePrice,
  computeTotalHours,
  isNonNegativeAmount,
  validateRoleHour,
} from "@/lib/service-pricing";

describe("preço do serviço", () => {
  it("soma horas × valor/hora no preço-base", () => {
    const items = [
      { hours: 10, hourlyRate: 150 },
      { hours: 2.5, hourlyRate: 80.1 },
    ];
    expect(computeBasePrice(items)).toBe(1700.25);
    expect(computeTotalHours(items)).toBe(12.5);
    expect(computeBasePrice([])).toBe(0);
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
