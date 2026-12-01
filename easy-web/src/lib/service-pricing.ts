/**
 * Regras de preço composto do serviço, espelhando ServiceModel no backend:
 * - preço-base = soma de horas × valor/hora de cada cargo;
 * - preço final = financeiro × (1 − peso/100) + comercial × peso/100.
 * Os valores exibidos aqui são uma prévia; o backend recalcula ao salvar.
 */

export interface RoleHourDraft {
  role: string;
  hours: number;
  hourlyRate: number;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const roleHourBasePrice = (item: Pick<RoleHourDraft, "hours" | "hourlyRate">) =>
  round2((Number(item.hours) || 0) * (Number(item.hourlyRate) || 0));

export const computeBasePrice = (items: Pick<RoleHourDraft, "hours" | "hourlyRate">[]) =>
  round2(items.reduce((sum, item) => sum + roleHourBasePrice(item), 0));

export const computeTotalHours = (items: Pick<RoleHourDraft, "hours">[]) =>
  items.reduce((sum, item) => sum + (Number(item.hours) || 0), 0);

export const clampWeight = (weight: number) =>
  Number.isFinite(weight) ? Math.min(100, Math.max(0, weight)) : 100;

export const computeFinalPrice = (
  financialPrice: number,
  commercialPrice: number,
  commercialWeight: number,
) => {
  const weight = clampWeight(commercialWeight) / 100;
  return round2((Number(financialPrice) || 0) * (1 - weight) + (Number(commercialPrice) || 0) * weight);
};

/** Mensagem de erro para um lançamento de horas, ou null se estiver válido. */
export const validateRoleHour = (item: { role: string; hours: string; hourlyRate: string }) => {
  if (!item.role.trim()) return "Informe o cargo.";
  const hours = Number(item.hours);
  if (item.hours === "" || !Number.isFinite(hours) || hours <= 0) return "As horas devem ser maiores que zero.";
  const rate = Number(item.hourlyRate);
  if (item.hourlyRate === "" || !Number.isFinite(rate) || rate < 0) return "O valor da hora não pode ser negativo.";
  return null;
};

/** Valor monetário não-negativo digitado num campo; "" é tratado como inválido. */
export const isNonNegativeAmount = (value: string) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

export const ROLE_SUGGESTIONS = ["Engenheiro", "Técnico", "Analista", "Coordenador", "Estagiário"];
