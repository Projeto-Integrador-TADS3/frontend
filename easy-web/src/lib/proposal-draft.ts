import { isExternalService, type ProposalDto, type ProposalItemPayload, type ServiceDto } from "@/lib/catalog";

export interface DraftProposalItem {
  key: string;
  equipmentId: string;
  technologyId: string;
  equipmentQuantity: string;
  sampleQuantity: string;
  serviceIds: string[];
}

let draftCounter = 0;
const nextKey = () => {
  draftCounter += 1;
  return `item-${Date.now()}-${draftCounter}`;
};

export const createEmptyDraftItem = (): DraftProposalItem => ({
  key: nextKey(),
  equipmentId: "",
  technologyId: "",
  equipmentQuantity: "1",
  sampleQuantity: "0",
  serviceIds: [],
});

export const draftItemsFromProposal = (proposal: ProposalDto): DraftProposalItem[] =>
  proposal.items.map((item) => ({
    key: nextKey(),
    equipmentId: item.equipmentId,
    technologyId: item.technologyId,
    equipmentQuantity: String(item.equipmentQuantity ?? 1),
    sampleQuantity: String(item.sampleQuantity ?? 0),
    serviceIds: item.services.map((service) => service.serviceId),
  }));

const toInt = (value: string) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : NaN;
};

/** Index pairs (same equipment + same technology) that the backend rejects. */
export const findDuplicateKeys = (items: DraftProposalItem[]) => {
  const seen = new Map<string, string>();
  const duplicates = new Set<string>();

  items.forEach((item) => {
    if (!item.equipmentId || !item.technologyId) return;
    const combo = `${item.equipmentId}::${item.technologyId}`;
    if (seen.has(combo)) {
      duplicates.add(item.key);
    } else {
      seen.set(combo, item.key);
    }
  });

  return duplicates;
};

const itemIssue = (item: DraftProposalItem, index: number): string | null => {
  const label = `Item ${index + 1}`;
  if (!item.equipmentId) return `${label}: selecione o equipamento.`;
  if (!item.technologyId) return `${label}: selecione a tecnologia.`;
  const quantity = toInt(item.equipmentQuantity);
  if (!(quantity >= 1)) return `${label}: a quantidade de equipamentos deve ser no mínimo 1.`;
  const samples = toInt(item.sampleQuantity);
  if (!(samples >= 0)) return `${label}: a quantidade de amostras deve ser 0 ou mais.`;
  if (item.serviceIds.length === 0) return `${label}: selecione ao menos um serviço.`;
  return null;
};

/** Todas as pendências dos itens (a primeira de cada item). */
export const listDraftItemIssues = (items: DraftProposalItem[]): string[] => {
  if (items.length === 0) return ["Adicione ao menos um item à proposta."];
  const issues = items.map(itemIssue).filter((issue): issue is string => issue !== null);
  if (findDuplicateKeys(items).size > 0) {
    issues.push(
      "O mesmo equipamento com a mesma tecnologia foi adicionado mais de uma vez. Escolha outra tecnologia ou remova o item repetido.",
    );
  }
  return issues;
};

export const validateDraftItems = (items: DraftProposalItem[]): string | null => listDraftItemIssues(items)[0] ?? null;

export const draftItemsToPayload = (items: DraftProposalItem[]): ProposalItemPayload[] =>
  items.map((item) => ({
    equipmentId: item.equipmentId,
    technologyId: item.technologyId,
    equipmentQuantity: toInt(item.equipmentQuantity),
    sampleQuantity: toInt(item.sampleQuantity),
    serviceIds: item.serviceIds,
  }));

/** Sum of service prices × equipment quantity; null when any price is hidden/absent. */
export const draftItemSubtotal = (
  item: DraftProposalItem,
  serviceById: Map<string, ServiceDto>,
): number | null => {
  const quantity = toInt(item.equipmentQuantity);
  if (!(quantity >= 1)) return null;
  let sum = 0;
  for (const serviceId of item.serviceIds) {
    const price = serviceById.get(serviceId)?.price;
    if (typeof price !== "number") return null;
    sum += price;
  }
  return sum * quantity;
};

/** Valor interno × subcontratado (serviços Externo); null quando algum preço não veio. */
export const draftTotalsByType = (
  items: DraftProposalItem[],
  serviceById: Map<string, ServiceDto>,
): { internal: number; subcontracted: number } | null => {
  let internal = 0;
  let subcontracted = 0;
  for (const item of items) {
    const quantity = toInt(item.equipmentQuantity);
    if (!(quantity >= 1)) return null;
    for (const serviceId of item.serviceIds) {
      const service = serviceById.get(serviceId);
      if (typeof service?.price !== "number") return null;
      if (isExternalService(service.type)) subcontracted += service.price * quantity;
      else internal += service.price * quantity;
    }
  }
  return { internal, subcontracted };
};

/** Total cheio do rascunho; null enquanto algum item não tem preço calculável. */
export const draftTotal = (items: DraftProposalItem[], serviceById: Map<string, ServiceDto>): number | null => {
  let total = 0;
  for (const item of items) {
    const subtotal = draftItemSubtotal(item, serviceById);
    if (subtotal === null) return null;
    total += subtotal;
  }
  return total;
};
