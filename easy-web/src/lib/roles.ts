export const ROLES = {
  Admin: "Admin",
  Comercial: "Comercial",
  Engenheiro: "Engenheiro",
} as const;

export const isEngenheiro = (role?: string) => role === ROLES.Engenheiro;

export const isAdmin = (role?: string) => role === ROLES.Admin;

export const canManageManufacturers = (role?: string) =>
  role === ROLES.Admin || role === ROLES.Comercial;

export const canManagePricing = (role?: string) =>
  role === ROLES.Admin || role === ROLES.Comercial;
