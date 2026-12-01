/**
 * Selo NATEL: um serviço do catálogo pode ser Rastreável ou Acreditado. Uma
 * proposta não pode misturar os dois; serviços sem classificação convivem com
 * qualquer um. Espelha a validação do backend para bloquear já na interface.
 */

export const SERVICE_CLASSIFICATION = {
  Rastreavel: 1,
  Acreditado: 2,
} as const;

export const SERVICE_CLASSIFICATION_LABELS: Record<number, string> = {
  [SERVICE_CLASSIFICATION.Rastreavel]: "Rastreável",
  [SERVICE_CLASSIFICATION.Acreditado]: "Acreditado",
};

export const NATEL_MIX_MESSAGE =
  "Uma proposta não pode misturar serviços Rastreáveis e Acreditados (selo NATEL). Separe os serviços em propostas diferentes.";

export const normalizeClassification = (value: unknown): number | null => {
  const numeric = Number(value);
  return numeric === SERVICE_CLASSIFICATION.Rastreavel || numeric === SERVICE_CLASSIFICATION.Acreditado
    ? numeric
    : null;
};

export const getClassificationLabel = (value: unknown) => {
  const classification = normalizeClassification(value);
  return classification === null ? "" : SERVICE_CLASSIFICATION_LABELS[classification];
};

type Classified = { classification?: number | null };

/** Classificações distintas presentes entre os serviços (ignora os sem classificação). */
export const distinctClassifications = (services: Classified[]) =>
  Array.from(
    new Set(services.map((service) => normalizeClassification(service.classification)).filter((c): c is number => c !== null)),
  );

/** Classificação da proposta, null se nenhuma, "mixed" se houver mistura. */
export const resolveProposalClassification = (services: Classified[]): number | null | "mixed" => {
  const classifications = distinctClassifications(services);
  if (classifications.length === 0) return null;
  return classifications.length > 1 ? "mixed" : classifications[0];
};

/** True se o serviço pode entrar numa proposta que já tem a classificação informada. */
export const isCompatible = (service: Classified, current: number | null | "mixed") => {
  const classification = normalizeClassification(service.classification);
  if (classification === null || current === null) return true;
  return current === classification;
};
