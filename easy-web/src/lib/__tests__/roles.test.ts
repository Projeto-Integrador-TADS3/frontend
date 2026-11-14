import { describe, expect, it } from "vitest";
import { canManagePricing, isAdmin, isEngenheiro, ROLES } from "@/lib/roles";

describe("perfis", () => {
  it("só Comercial e Admin gerenciam preços", () => {
    expect(canManagePricing(ROLES.Comercial)).toBe(true);
    expect(canManagePricing(ROLES.Admin)).toBe(true);
    expect(canManagePricing(ROLES.Engenheiro)).toBe(false);
    expect(canManagePricing(undefined)).toBe(false);
    expect(canManagePricing("Outro")).toBe(false);
  });

  it("identifica Engenheiro e Admin", () => {
    expect(isEngenheiro(ROLES.Engenheiro)).toBe(true);
    expect(isEngenheiro(ROLES.Admin)).toBe(false);
    expect(isAdmin(ROLES.Admin)).toBe(true);
  });
});
