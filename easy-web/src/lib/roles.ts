export const ROLES = {
  Admin: "Admin",
  Comercial: "Comercial",
  Engenheiro: "Engenheiro",
} as const;

export const isEngenheiro = (role?: string) => role === ROLES.Engenheiro;

export const isAdmin = (role?: string) => role === ROLES.Admin;

export const isComercial = (role?: string) => role === ROLES.Comercial;

/**
 * Cadastros técnicos (equipamento, serviço, fabricante, laboratório e organismo):
 * Engenheiro e Admin mantêm; o Comercial só visualiza (igual à API).
 */
export const canManageCatalog = (role?: string) => role === ROLES.Admin || role === ROLES.Engenheiro;

export const canManageManufacturers = canManageCatalog;

/** Organismos certificadores e laboratórios: Engenheiro e Admin (igual à API). */
export const canManageCertificationBodies = canManageCatalog;

/** Seção de preço do serviço: Comercial e Admin. É a única coisa que o Comercial altera no serviço. */
export const canManagePricing = (role?: string) =>
  role === ROLES.Admin || role === ROLES.Comercial;
