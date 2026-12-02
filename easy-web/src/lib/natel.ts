/**
 * Selo Anatel (chamado de NATEL nas versões anteriores do sistema). O selo vem
 * do equipamento: equipamento acreditado faz a proposta receber o selo
 * automaticamente. "Rastreável" só aparece em propostas antigas.
 */

export const SEAL_NAME = "Selo Anatel";

export const SERVICE_CLASSIFICATION = {
  Rastreavel: 1,
  Acreditado: 2,
} as const;

export const SERVICE_CLASSIFICATION_LABELS: Record<number, string> = {
  [SERVICE_CLASSIFICATION.Rastreavel]: "Rastreável",
  [SERVICE_CLASSIFICATION.Acreditado]: "Acreditado",
};

export const normalizeClassification = (value: unknown): number | null => {
  if (value === "Rastreavel") return SERVICE_CLASSIFICATION.Rastreavel;
  if (value === "Acreditado") return SERVICE_CLASSIFICATION.Acreditado;
  const numeric = Number(value);
  return numeric === SERVICE_CLASSIFICATION.Rastreavel || numeric === SERVICE_CLASSIFICATION.Acreditado
    ? numeric
    : null;
};

export const getClassificationLabel = (value: unknown) => {
  const classification = normalizeClassification(value);
  return classification === null ? "" : SERVICE_CLASSIFICATION_LABELS[classification];
};

type Accreditable = { isAccredited?: boolean | null };

/** Classificação de um serviço do catálogo: Acreditado quando o equipamento é acreditado. */
export const classificationOf = (service: Accreditable): number | null =>
  service.isAccredited ? SERVICE_CLASSIFICATION.Acreditado : null;

/** A proposta recebe o selo quando algum serviço escolhido é de equipamento acreditado. */
export const resolveProposalClassification = (services: Accreditable[]): number | null =>
  services.some((service) => service.isAccredited) ? SERVICE_CLASSIFICATION.Acreditado : null;
