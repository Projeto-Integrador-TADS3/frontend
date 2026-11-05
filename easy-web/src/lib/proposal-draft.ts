import type { ProposalDto, ProposalItemPayload, ServiceDto } from "@/lib/catalog";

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

export const validateDraftItems = (items: DraftProposalItem[]): string | null => {
  if (items.length === 0) {
    return "Adicione ao menos um item à proposta.";
  }

  for (const [index, item] of items.entries()) {
    const label = `Item ${index + 1}`;
    if (!item.equipmentId) return `${label}: selecione o equipamento.`;
    if (!item.technologyId) return `${label}: selecione a tecnologia.`;
    const quantity = toInt(item.equipmentQuantity);
    if (!(quantity >= 1)) return `${label}: a quantidade de equipamentos deve ser no mínimo 1.`;
    const samples = toInt(item.sampleQuantity);
    if (!(samples >= 0)) return `${label}: a quantidade de amostras deve ser 0 ou mais.`;
    if (item.serviceIds.length === 0) return `${label}: selecione ao menos um serviço.`;
  }

  if (findDuplicateKeys(items).size > 0) {
    return "O mesmo equipamento com a mesma tecnologia foi adicionado mais de uma vez. Escolha outra tecnologia ou remova o item repetido.";
  }

  return null;
};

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
