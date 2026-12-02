import { authFetch, safeFetch } from "@/lib/auth";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export interface ManufacturerDto {
  id: string;
  name: string;
  version?: number;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface ManufacturerModelDto {
  id: string;
  manufacturerId: string;
  name: string;
}

export interface TechnologyDto {
  id: string;
  name: string;
}

export interface AuditLogDto {
  id: string;
  entityName: string;
  entityId: string;
  action: "Created" | "Updated" | "Deleted";
  propertyName: string | null;
  oldValue: string | null;
  newValue: string | null;
  changedByUserId: string | null;
  changedByUserName: string;
  changedAt: string;
}

export interface AuditLogFilters {
  entityName?: string;
  entityId?: string;
  page?: number;
  pageSize?: number;
}

export const AUDIT_ENTITIES = {
  Equipment: "Equipment",
  Service: "Service",
  Manufacturer: "Manufacturer",
  Client: "Client",
  Proposal: "Proposal",
  User: "User",
  ProposalDocumentSettings: "ProposalDocumentSettings",
  EquipmentPhoto: "EquipmentPhoto",
} as const;

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  [AUDIT_ENTITIES.Equipment]: "Equipamento",
  [AUDIT_ENTITIES.Service]: "Serviço",
  [AUDIT_ENTITIES.Manufacturer]: "Fabricante",
  CriticalAnalysis: "Análise Crítica (extinta)",
  Technology: "Tecnologia",
  ManufacturerModelEntry: "Modelo do fabricante",
  [AUDIT_ENTITIES.Client]: "Cliente",
  [AUDIT_ENTITIES.Proposal]: "Proposta",
  [AUDIT_ENTITIES.User]: "Usuário",
  [AUDIT_ENTITIES.ProposalDocumentSettings]: "Modelo da proposta",
  [AUDIT_ENTITIES.EquipmentPhoto]: "Foto de equipamento",
  // Nomes das classes do backend que aparecem no histórico sem filtro próprio.
  Company: "Cliente",
  Contact: "Contato do cliente",
  ProposalItem: "Item da proposta",
  ProposalService: "Serviço da proposta",
  CertificationBody: "Organismo certificador",
  Laboratory: "Laboratório",
  EquipmentTechnology: "Tecnologia do equipamento",
  ServiceRoleHour: "Horas por função do serviço",
};

export const AUDIT_ACTION_LABELS: Record<AuditLogDto["action"], string> = {
  Created: "Criado",
  Updated: "Atualizado",
  Deleted: "Excluído",
};

export const getAuditEntityLabel = (entityName: string) =>
  AUDIT_ENTITY_LABELS[entityName] ?? entityName;

export const getAuditActionLabel = (action: AuditLogDto["action"]) => AUDIT_ACTION_LABELS[action];

export const getAuditActionClass = (action: AuditLogDto["action"]) => {
  if (action === "Created") {
    return "bg-emerald-100 text-emerald-700";
  }

  if (action === "Deleted") {
    return "bg-red-100 text-red-600";
  }

  return "bg-amber-100 text-amber-700";
};

export interface EquipmentPhotoDto {
  id: string;
  url: string;
  isPrimary: boolean;
  order: number;
}

export interface EquipmentTechnologyDto {
  id: string;
  /** Tecnologia do catálogo. */
  technologyId: string | null;
  name: string;
  /** Escopo da tecnologia neste equipamento (HTML). */
  scope: string;
}

/** Tipo do equipamento: sempre Ensaio ou Calibração. */
export const EQUIPMENT_TYPE = {
  Ensaio: 1,
  Calibracao: 2,
} as const;

export const EQUIPMENT_TYPE_LABELS: Record<number, string> = {
  [EQUIPMENT_TYPE.Ensaio]: "Ensaio",
  [EQUIPMENT_TYPE.Calibracao]: "Calibração",
};

export const normalizeEquipmentType = (value: unknown): number => {
  if (value === "Calibracao" || Number(value) === EQUIPMENT_TYPE.Calibracao) return EQUIPMENT_TYPE.Calibracao;
  return EQUIPMENT_TYPE.Ensaio;
};

export const getEquipmentTypeLabel = (value: unknown) => EQUIPMENT_TYPE_LABELS[normalizeEquipmentType(value)];

export interface EquipmentDto {
  id: string;
  name: string;
  manufacturerId: string;
  manufacturerName?: string;
  model: string;
  manufacturerModelId?: string | null;
  type: number | string;
  /** Acreditado: a proposta recebe o selo Anatel automaticamente. */
  isAccredited: boolean;
  /** Equipamento de origem, quando esta instância nasceu de uma alteração feita no serviço. */
  sourceEquipmentId?: string | null;
  isActive: boolean;
  technologies: EquipmentTechnologyDto[];
  version?: number;
  createdAt?: string;
  updatedAt?: string | null;
  photos?: EquipmentPhotoDto[];
}

type MaybeCollection<T> = T[] | { $values?: T[] } | null | undefined;

type RawEquipmentDto = Omit<EquipmentDto, "photos" | "technologies"> & {
  photos?: MaybeCollection<EquipmentPhotoDto>;
  technologies?: MaybeCollection<EquipmentTechnologyDto>;
};

export interface EquipmentTechnologyPayload {
  /** Sem id, a tecnologia é procurada pelo nome e criada no catálogo se não existir. */
  technologyId?: string | null;
  name: string;
  scope?: string;
}

export interface CreateEquipmentPayload {
  name: string;
  manufacturerId: string;
  /** Nome do modelo; se não existir para o fabricante, é criado. */
  model: string;
  type: number;
  isAccredited: boolean;
  isActive: boolean;
  technologies: EquipmentTechnologyPayload[];
}

export type UpdateEquipmentPayload = CreateEquipmentPayload;

/** Valores monetários são omitidos pelo backend quando o usuário é Engenheiro. */
export interface ServiceRoleHourDto {
  id?: string;
  serviceId?: string;
  role: string;
  hours: number;
  hourlyRate?: number;
  basePrice?: number;
}

export interface ServiceDto {
  id: string;
  equipmentId: string;
  equipmentName: string;
  equipmentType?: number | string | null;
  /** Equipamento acreditado: gera o selo Anatel na proposta. */
  isAccredited: boolean;
  technologyId: string | null;
  technologyName: string;
  /** Identificação do serviço: tipo do equipamento, tecnologia e equipamento. */
  label: string;
  engineerHours: number;
  technicianHours: number;
  price?: number;
  basePrice?: number;
  financialPrice?: number;
  commercialPrice?: number;
  commercialWeight?: number;
  deadlineDays: number;
  type: number | string;
  version?: number;
  roleHours?: ServiceRoleHourDto[];
}

export interface ContactDto {
  id: string;
  companyId?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface ContactPayload {
  id?: string;
  name: string;
  email: string;
  phone: string;
  role?: string;
}

export interface ClientDto {
  id: string;
  name: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  municipalRegistration: string;
  email: string;
  phone: string;
  website: string;
  segment: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  address: string;
  fullAddress: string;
  notes: string;
  /** Condição de pagamento padrão. Omitida para quem não vê valores. */
  defaultPaymentTerms?: string;
  contacts: ContactDto[];
  version?: number;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: string;
  cpf?: string;
}

export interface UpdateUserPayload {
  name: string;
  email: string;
  cpf: string;
  role: string;
}

/** Lançamento de horas por cargo enviado à API (o backend calcula o preço-base). */
export interface ServiceRoleHourPayload {
  role: string;
  hours: number;
  hourlyRate: number;
}

/** Campos de preço: só Comercial/Admin enviam; o backend ignora os de outros perfis. */
interface ServicePricingPayload {
  price?: number;
  financialPrice?: number;
  commercialPrice?: number;
  commercialWeight?: number;
  /** Substitui toda a composição; omitido mantém a atual. */
  roleHours?: ServiceRoleHourPayload[];
}

/** Campos operacionais: Engenheiro e Admin. O backend ignora os do Comercial. */
interface ServiceOperationalPayload {
  /**
   * Campos do equipamento como estão no formulário do serviço. Se algum for diferente do
   * equipamento escolhido, o backend cria uma nova instância do equipamento para o serviço.
   */
  equipment?: CreateEquipmentPayload;
  technologyId?: string | null;
  technologyName?: string;
  deadlineDays: number;
  type: number;
  engineerHours?: number;
  technicianHours?: number;
}

export interface CreateServicePayload extends ServicePricingPayload, ServiceOperationalPayload {
  equipmentId?: string | null;
}

export type UpdateServicePayload = ServicePricingPayload & Partial<ServiceOperationalPayload>;

export interface CreateClientPayload {
  name: string;
  tradeName?: string;
  cnpj: string;
  stateRegistration?: string;
  municipalRegistration?: string;
  email?: string;
  phone?: string;
  website?: string;
  segment?: string;
  zipCode?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  address?: string;
  notes?: string;
  defaultPaymentTerms?: string;
  contacts: ContactPayload[];
}

export type UpdateClientPayload = CreateClientPayload;

export interface ClientOverviewStatsDto {
  totalProposals: number;
  issued: number;
  approved: number;
  rejected: number;
  inAnalysis: number;
  awaitingClient: number;
  inExecution: number;
  completed: number;
  approvedValue?: number;
  lastProposalAt: string | null;
}

export interface ClientProposalSummaryDto {
  id: string;
  code: string;
  revision: number;
  displayCode: string;
  status: number | string;
  stage: number | string;
  createdAt: string;
  updatedAt: string | null;
  approvedAt: string | null;
  itemsCount: number;
  totalEquipmentQuantity: number;
  totalSampleQuantity: number;
  totalPrice?: number;
  finalPrice?: number;
}

export interface ClientOverviewDto {
  client: ClientDto;
  stats: ClientOverviewStatsDto;
  proposals: ClientProposalSummaryDto[];
}

export interface CreateManufacturerPayload {
  name: string;
}

export type UpdateManufacturerPayload = CreateManufacturerPayload;

export interface ProposalContactSnapshotDto {
  id: string | null;
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface ProposalClientSnapshotDto {
  name: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  municipalRegistration: string;
  email: string;
  phone: string;
  fullAddress: string;
  city: string;
  state: string;
  clientVersion: number;
  contact: ProposalContactSnapshotDto | null;
}

export interface ProposalRoleHourDto {
  role: string;
  hours: number;
  hourlyRate?: number;
  basePrice?: number;
}

export interface ProposalItemServiceDto {
  id: string;
  serviceId: string;
  serviceVersion: number;
  description: string;
  type: number | string;
  deadlineDays: number;
  unitPrice?: number;
  lineTotal?: number;
  basePriceAtTime?: number;
  financialPriceAtTime?: number;
  commercialPriceAtTime?: number;
  commercialWeightAtTime?: number;
  roleHours: ProposalRoleHourDto[];
  /** Snapshot do selo Anatel do serviço (Acreditado; Rastreável só em propostas antigas). */
  classification?: number | null;
}

export interface NatelTemplateDto {
  title: string;
  statement: string;
}

/** Selo Anatel da proposta: presente quando há equipamento acreditado. */
export interface NatelDto {
  hasSeal: boolean;
  classification: number | null;
  label: string;
  template: NatelTemplateDto | null;
}

export interface ProposalItemDto {
  id: string;
  order: number;
  equipmentId: string;
  equipmentVersion: number;
  equipmentName: string;
  equipmentModel: string;
  manufacturerName: string;
  requirement: string;
  scope: string;
  technologyId: string;
  technologyName: string;
  technologyDescription: string;
  criticalAnalysisId: string;
  criticalAnalysisVersion: number;
  criticalAnalysisTitle: string;
  criticalAnalysisContent: string;
  engineerHours: number;
  technicianHours: number;
  equipmentQuantity: number;
  sampleQuantity: number;
  subtotal?: number;
  services: ProposalItemServiceDto[];
}

export type ProposalEventType = "Created" | "Revised" | "StatusChanged" | "StageChanged" | "DocumentGenerated" | "DocumentEdited" | "DocumentDownloaded";

export interface ProposalEventDto {
  id: string;
  type: ProposalEventType | string;
  fromValue: string | null;
  toValue: string | null;
  userName: string;
  createdAt: string;
}

export interface ProposalDto {
  id: string;
  code: string;
  revision: number;
  displayCode: string;
  isCurrentRevision: boolean;
  previousRevisionId: string | null;
  supersededByProposalId: string | null;
  supersededAt: string | null;
  revisionReason: string;
  clientId: string;
  userId: string;
  userName: string;
  status: number | string;
  stage: number | string;
  createdAt: string;
  updatedAt?: string | null;
  approvedAt?: string | null;
  /** Quando foi aprovada ou reprovada. */
  decidedAt?: string | null;
  /** Maior prazo (dias corridos) entre os serviços, congelado na criação. */
  maxDeadlineDays?: number;
  /** Aprovação + maior prazo. */
  expectedDeliveryAt?: string | null;
  notes: string;
  client: ProposalClientSnapshotDto | null;
  totalPrice?: number;
  totalEquipmentQuantity: number;
  totalSampleQuantity: number;
  laboratoryId?: string | null;
  laboratoryName?: string;
  /** yyyy-MM-dd. Propostas antigas: null. */
  requestedAt?: string | null;
  /** Dias entre a solicitação e a emissão. */
  responseDays?: number | null;
  language?: number;
  resultLanguage?: number;
  certificationBody?: ProposalCertificationBodyDto | null;
  deliverables?: number[];
  /** Campos comerciais: omitidos para Engenheiro. */
  internalValue?: number;
  subcontractedValue?: number;
  discountType?: number;
  discountValue?: number;
  discountAmount?: number;
  finalPrice?: number;
  paymentMethod?: number | null;
  installments?: number | null;
  paymentNotes?: string;
  paymentTermsText?: string;
  items: ProposalItemDto[];
  events: ProposalEventDto[];
  /** Quem está editando a revisão atual, se houver. */
  editLock?: ProposalEditLockDto | null;
  natel?: NatelDto | null;
}

export interface ProposalEditLockDto {
  proposalId: string;
  code: string;
  userId: string;
  userName: string;
  acquiredAt: string;
  expiresAt: string;
  leaseSeconds: number;
  isMine: boolean;
}

export interface ProposalLockChangedEvent {
  proposalId: string;
  code: string;
  userId: string | null;
  userName: string | null;
  acquiredAt: string | null;
  expiresAt: string | null;
}

export interface ProposalRevisionSummaryDto {
  id: string;
  revision: number;
  displayCode: string;
  status: number | string;
  stage: number | string;
  isCurrentRevision: boolean;
  revisionReason: string;
  createdAt: string;
  userName: string;
  supersededAt: string | null;
  totalPrice?: number;
  finalPrice?: number;
}

export interface ProposalItemPayload {
  equipmentId: string;
  technologyId: string;
  equipmentQuantity: number;
  sampleQuantity: number;
  serviceIds: string[];
}

export interface ProposalCertificationBodyPayload {
  id: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  reference?: string;
}

/** Solicitação, entrega e condições comerciais. Na revisão, campo ausente herda da revisão atual. */
export interface ProposalDetailsPayload {
  userId?: string;
  laboratoryId?: string;
  /** yyyy-MM-dd. */
  requestedAt?: string;
  language?: number;
  resultLanguage?: number;
  /** null remove o organismo. */
  certificationBody?: ProposalCertificationBodyPayload | null;
  deliverables?: number[];
  discountType?: number;
  discountValue?: number;
  paymentMethod?: number;
  installments?: number;
  paymentNotes?: string;
}

/**
 * Ajuste dos textos e cláusulas do documento só desta proposta, enviado junto com a criação ou a revisão.
 * Ausente = sem ajuste (na revisão, herda o da revisão atual). `{}` = volta ao modelo.
 */
export type ProposalDocumentOverridePayload = Partial<SaveProposalDocumentOverridePayload>;

export interface ProposalPayload extends ProposalDetailsPayload {
  documentOverride?: ProposalDocumentOverridePayload;
  clientId: string;
  contactId?: string;
  notes?: string;
  items: ProposalItemPayload[];
}

export interface ProposalRevisionPayload extends ProposalDetailsPayload {
  documentOverride?: ProposalDocumentOverridePayload;
  clientId?: string;
  contactId?: string;
  notes?: string;
  revisionReason: string;
  items: ProposalItemPayload[];
}

export interface ProposalCertificationBodyDto {
  id: string;
  name: string;
  type: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  reference: string;
}

export interface LaboratoryDto {
  id: string;
  name: string;
  isActive: boolean;
}

export interface SaveLaboratoryPayload {
  name: string;
  isActive: boolean;
}

export interface CertificationBodyDto {
  id: string;
  name: string;
  type: number;
  email: string;
  phone: string;
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface SaveCertificationBodyPayload {
  name: string;
  type: number;
  email?: string;
  phone?: string;
  isActive: boolean;
}

export const PROPOSAL_LANGUAGE = { Portugues: 1, Ingles: 2 } as const;
export const PROPOSAL_LANGUAGE_LABELS: Record<number, string> = { 1: "Português", 2: "Inglês" };

export const DELIVERABLE_TYPE = { CertificadoCalibracao: 1, CertificadoEnsaio: 2, SeloAnatel: 3, CertificadoAnatel: 4, SeloInmetro: 5 } as const;
export const DELIVERABLE_LABELS: Record<number, string> = {
  1: "Certificado de calibração",
  2: "Certificado de ensaio",
  3: "Selo Anatel",
  4: "Certificado Anatel",
  5: "Selo Inmetro",
};

/** O que cada entregável significa, mostrado na proposta para quem monta e para quem lê (sem jargão). */
export const DELIVERABLE_HINTS: Record<number, string> = {
  1: "Documento do laboratório com o resultado da calibração do equipamento.",
  2: "Relatório do laboratório com os resultados dos ensaios realizados.",
  3: "Selo da Anatel, que o produto homologado exibe junto do número de homologação.",
  4: "Certificado de homologação da Anatel, emitido ao fim do processo.",
  5: "Selo de identificação da conformidade do Inmetro, aplicado ao produto aprovado.",
};
export const DELIVERABLE_SHORT_LABELS: Record<number, string> = {
  1: "Calibração",
  2: "Ensaio",
  3: "Selo Anatel",
  4: "Cert. Anatel",
  5: "Selo Inmetro",
};

export const DISCOUNT_TYPE = { Percentual: 1, Valor: 2 } as const;

export const PAYMENT_METHOD = { ConformeCadastro: 1, AVista: 2, Parcelado: 3 } as const;
export const PAYMENT_METHOD_LABELS: Record<number, string> = {
  1: "Conforme cadastro do cliente",
  2: "À vista",
  3: "Parcelado",
};

export const CERTIFICATION_BODY_TYPE = { OCD: 1, OCP: 2, Outro: 3 } as const;
export const CERTIFICATION_BODY_TYPE_LABELS: Record<number, string> = { 1: "OCD", 2: "OCP", 3: "Outro" };

export const getDeliverableLabels = (deliverables?: number[] | null) =>
  (deliverables ?? []).map((value) => DELIVERABLE_LABELS[value] ?? String(value));

export type ProposalLiveAction = "created" | "revised" | "status" | "stage" | "deleted";

export interface ProposalChangedEvent {
  proposalId: string;
  code: string;
  revision: number;
  clientId: string;
  status: number | string;
  stage: number | string;
  action: ProposalLiveAction;
  at: string;
}

export const VERSIONED_ENTITIES = {
  Equipment: "Equipment",
  Service: "Service",
  Client: "Client",
  Manufacturer: "Manufacturer",
  CertificationBody: "CertificationBody",
} as const;

export type VersionedEntityName = (typeof VERSIONED_ENTITIES)[keyof typeof VERSIONED_ENTITIES];

export interface EntityVersionDto {
  id: string;
  entityName: string;
  entityId: string;
  version: number;
  changedByUserName: string;
  changedAt: string;
  snapshot: Record<string, unknown>;
}

export interface HealthCheckDto {
  status: string;
  message: string;
  timestamp: string;
}

export interface SystemStatusDto {
  environment: string;
  version: string;
  databaseStatus: string;
  timestamp: string;
}

export const PROPOSAL_STATUS_LABELS: Record<number, string> = {
  1: "Emitida",
  2: "Aprovada",
  3: "Reprovada",
};

export const SERVICE_TYPE_LABELS: Record<number, string> = {
  1: "Interno",
  2: "Externo",
};

export const PROPOSAL_STAGE_LABELS: Record<number, string> = {
  1: "Em análise",
  2: "Aguardando cliente",
  3: "Em execução",
  4: "Concluída",
};

export const getProposalStatusLabel = (status: number | string) => {
  const numericStatus = Number(status);
  return PROPOSAL_STATUS_LABELS[numericStatus] ?? String(status);
};

export const getProposalStageLabel = (stage: number | string) => {
  const numericStage = Number(stage);
  return PROPOSAL_STAGE_LABELS[numericStage] ?? String(stage);
};

/** Serviço subcontratado (Externo). A API pode mandar o número ou o nome. */
export const isExternalService = (type: number | string | undefined) => Number(type) === 2 || type === "Externo";

/** Valor que vale para o cliente: o final (com desconto) quando veio, senão o cheio. */
export const proposalValue = (proposal: { finalPrice?: number | null; totalPrice?: number | null } | null | undefined) =>
  proposal?.finalPrice ?? proposal?.totalPrice ?? undefined;

export const getServiceTypeLabel = (type: number | string) => {
  const numericType = Number(type);
  return SERVICE_TYPE_LABELS[numericType] ?? String(type);
};

export const getProposalStatusClass = (status: number | string) => {
  const numericStatus = Number(status);

  if (numericStatus === 2) {
    return "bg-emerald-100 text-emerald-700";
  }

  if (numericStatus === 3) {
    return "bg-red-100 text-red-700";
  }

  return "bg-amber-100 text-amber-700";
};

export const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** True when a money value was sent by the backend (key absent for Engenheiro). */
export const hasValue = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

export const formatHours = (value: number | null | undefined) =>
  `${Number(value ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} h`;

export const formatDateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString("pt-BR") : "-";

export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "-";

export const getProposalEventLabel = (event: ProposalEventDto) => {
  if (event.type === "Created") return "Proposta criada";
  if (event.type === "Revised") return `Nova revisão (${event.toValue ?? ""})`.replace(" ()", "");
  if (event.type === "StatusChanged") {
    const from = event.fromValue ? getProposalStatusLabel(event.fromValue) : "-";
    const to = event.toValue ? getProposalStatusLabel(event.toValue) : "-";
    return `Status: ${from} → ${to}`;
  }
  if (event.type === "StageChanged") {
    const from = event.fromValue ? getProposalStageLabel(event.fromValue) : "-";
    const to = event.toValue ? getProposalStageLabel(event.toValue) : "-";
    return `Etapa: ${from} → ${to}`;
  }
  if (event.type === "DocumentGenerated") {
    return event.toValue === "refreshed"
      ? "Documento da proposta atualizado com os textos atuais"
      : "Documento da proposta gerado";
  }
  if (event.type === "DocumentEdited") {
    return event.toValue === "reset"
      ? "Textos do documento restaurados para o modelo"
      : "Textos do documento ajustados para esta proposta";
  }
  if (event.type === "DocumentDownloaded") return "Cliente baixou o PDF da proposta";
  return event.type;
};

const readErrorMessage = async (response: Response) => {
  try {
    const body = await response.json();
    return body?.message ?? body?.title ?? "Não foi possível concluir a operação.";
  } catch {
    return "Não foi possível concluir a operação.";
  }
};

/** Erro da API: a mensagem de sempre e, em dados inválidos, as mensagens por campo (`errors`). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly fieldErrors: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const readApiError = async (response: Response): Promise<ApiError> => {
  try {
    const body = await response.json();
    const errors = body?.errors && typeof body.errors === "object" ? Object.values(body.errors as Record<string, unknown>) : [];
    const fieldErrors = errors.flat().filter((item): item is string => typeof item === "string" && item.trim() !== "");
    return new ApiError(body?.message ?? body?.title ?? "Não foi possível concluir a operação.", [...new Set(fieldErrors)]);
  } catch {
    return new ApiError("Não foi possível concluir a operação.");
  }
};

const unwrapCollection = <T>(payload: MaybeCollection<T>): T[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload?.$values ?? [];
};

const normalizeEquipment = (raw: RawEquipmentDto): EquipmentDto => ({
  ...raw,
  type: normalizeEquipmentType(raw.type),
  isAccredited: Boolean(raw.isAccredited),
  photos: unwrapCollection(raw.photos),
  technologies: unwrapCollection(raw.technologies).map((technology) => ({
    ...technology,
    technologyId: technology.technologyId ?? null,
    scope: technology.scope ?? "",
  })),
});

type RawClientDto = Omit<ClientDto, "contacts"> & { contacts?: MaybeCollection<ContactDto> };

const normalizeClient = (raw: RawClientDto): ClientDto => ({
  ...raw,
  contacts: unwrapCollection(raw.contacts),
});

type RawService = Omit<ServiceDto, "roleHours"> & { roleHours?: MaybeCollection<ServiceRoleHourDto> };

const normalizeService = (raw: RawService): ServiceDto => ({
  ...raw,
  label: raw.label ?? "",
  equipmentName: raw.equipmentName ?? "",
  technologyName: raw.technologyName ?? "",
  technologyId: raw.technologyId ?? null,
  isAccredited: Boolean(raw.isAccredited),
  engineerHours: Number(raw.engineerHours ?? 0),
  technicianHours: Number(raw.technicianHours ?? 0),
  roleHours: unwrapCollection(raw.roleHours),
});

type RawProposal = Omit<ProposalDto, "items" | "events"> & {
  items?: MaybeCollection<
    Omit<ProposalItemDto, "services"> & {
      services?: MaybeCollection<
        Omit<ProposalItemServiceDto, "roleHours"> & {
          roleHours?: MaybeCollection<ProposalRoleHourDto>;
        }
      >;
    }
  >;
  events?: MaybeCollection<ProposalEventDto>;
};

const normalizeProposal = (raw: RawProposal): ProposalDto => ({
  ...raw,
  items: unwrapCollection(raw.items)
    .map((item) => ({
      ...item,
      services: unwrapCollection(item.services).map((service) => ({
        ...service,
        roleHours: unwrapCollection(service.roleHours),
      })),
    }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  events: unwrapCollection(raw.events),
});

/**
 * Serializes query params. Arrays become repeated keys (`status=1&status=2`);
 * undefined, null, empty strings and empty arrays are skipped.
 */
export const buildQuery = (params: object) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value
        .filter((item) => item !== undefined && item !== null && item !== "")
        .forEach((item) => searchParams.append(key, String(item)));
      return;
    }

    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await authFetch(path, init);

  if (!response.ok) {
    throw await readApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
};

const publicRequest = async <T>(path: string): Promise<T> => {
  const response = await safeFetch(`${API_BASE_URL}${path}`);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
};

const jsonBody = (payload: unknown): RequestInit => ({
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(payload),
});

export const getHealthCheck = async (): Promise<HealthCheckDto> =>
  publicRequest<HealthCheckDto>("/api/health/check");

export const getSystemStatus = async (): Promise<SystemStatusDto> =>
  publicRequest<SystemStatusDto>("/api/health/status");

export const getClients = async (): Promise<ClientDto[]> => {
  const payload = await request<MaybeCollection<RawClientDto>>("/api/clients");
  return unwrapCollection(payload).map(normalizeClient);
};

export const getClient = async (id: string): Promise<ClientDto> =>
  normalizeClient(await request<RawClientDto>(`/api/clients/${id}`));

export const getClientOverview = async (id: string): Promise<ClientOverviewDto> => {
  const payload = await request<
    Omit<ClientOverviewDto, "client" | "proposals"> & {
      client: RawClientDto;
      proposals?: MaybeCollection<ClientProposalSummaryDto>;
    }
  >(`/api/clients/${id}/overview`);

  return {
    ...payload,
    client: normalizeClient(payload.client),
    proposals: unwrapCollection(payload.proposals),
  };
};

export const createClient = async (payload: CreateClientPayload): Promise<ClientDto> =>
  normalizeClient(
    await request<RawClientDto>("/api/clients", {
      method: "POST",
      ...jsonBody(payload),
    }),
  );

export const updateClient = async (
  id: string,
  payload: UpdateClientPayload,
): Promise<ClientDto> =>
  normalizeClient(
    await request<RawClientDto>(`/api/clients/${id}`, {
      method: "PUT",
      ...jsonBody(payload),
    }),
  );

export const deleteClient = async (id: string): Promise<void> =>
  request<void>(`/api/clients/${id}`, {
    method: "DELETE",
  });

export const getManufacturers = async (): Promise<ManufacturerDto[]> => {
  const payload = await request<ManufacturerDto[] | { $values?: ManufacturerDto[] }>(
    "/api/manufacturers",
  );
  return unwrapCollection(payload);
};

export const createManufacturer = async (
  payload: CreateManufacturerPayload,
): Promise<ManufacturerDto> =>
  request<ManufacturerDto>("/api/manufacturers", {
    method: "POST",
    ...jsonBody(payload),
  });

export const getManufacturer = async (id: string): Promise<ManufacturerDto> =>
  request<ManufacturerDto>(`/api/manufacturers/${id}`);

export const updateManufacturer = async (
  id: string,
  payload: UpdateManufacturerPayload,
): Promise<ManufacturerDto> =>
  request<ManufacturerDto>(`/api/manufacturers/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const deleteManufacturer = async (id: string): Promise<void> =>
  request<void>(`/api/manufacturers/${id}`, {
    method: "DELETE",
  });

export const getLaboratories = async (includeInactive = false): Promise<LaboratoryDto[]> =>
  unwrapCollection(
    await request<MaybeCollection<LaboratoryDto>>(`/api/laboratories${buildQuery({ includeInactive: includeInactive || undefined })}`),
  );

export const createLaboratory = async (payload: SaveLaboratoryPayload): Promise<LaboratoryDto> =>
  request<LaboratoryDto>("/api/laboratories", { method: "POST", ...jsonBody(payload) });

export const updateLaboratory = async (id: string, payload: SaveLaboratoryPayload): Promise<LaboratoryDto> =>
  request<LaboratoryDto>(`/api/laboratories/${id}`, { method: "PUT", ...jsonBody(payload) });

export const deleteLaboratory = async (id: string): Promise<void> =>
  request<void>(`/api/laboratories/${id}`, { method: "DELETE" });

export const getCertificationBodies = async (includeInactive = false): Promise<CertificationBodyDto[]> =>
  unwrapCollection(
    await request<MaybeCollection<CertificationBodyDto>>(
      `/api/certification-bodies${buildQuery({ includeInactive: includeInactive || undefined })}`,
    ),
  );

export const createCertificationBody = async (
  payload: SaveCertificationBodyPayload,
): Promise<CertificationBodyDto> =>
  request<CertificationBodyDto>("/api/certification-bodies", { method: "POST", ...jsonBody(payload) });

export const updateCertificationBody = async (
  id: string,
  payload: SaveCertificationBodyPayload,
): Promise<CertificationBodyDto> =>
  request<CertificationBodyDto>(`/api/certification-bodies/${id}`, { method: "PUT", ...jsonBody(payload) });

export const deleteCertificationBody = async (id: string): Promise<void> =>
  request<void>(`/api/certification-bodies/${id}`, { method: "DELETE" });

/** Catálogo de tecnologias (dropdown). */
export const getTechnologies = async (search?: string): Promise<TechnologyDto[]> =>
  unwrapCollection(await request<MaybeCollection<TechnologyDto>>(`/api/equipment/technologies${buildQuery({ search })}`));

/** Salva a tecnologia no catálogo (ou devolve a existente com o mesmo nome). */
export const createTechnology = async (name: string): Promise<TechnologyDto> =>
  request<TechnologyDto>("/api/equipment/technologies", { method: "POST", ...jsonBody({ name }) });

/** Modelos já cadastrados do fabricante, para sugerir enquanto o usuário digita. */
export const getManufacturerModels = async (manufacturerId: string, search?: string): Promise<ManufacturerModelDto[]> =>
  unwrapCollection(
    await request<MaybeCollection<ManufacturerModelDto>>(
      `/api/manufacturers/${manufacturerId}/models${buildQuery({ search })}`,
    ),
  );

export const getAuditLogs = async (params: AuditLogFilters = {}): Promise<AuditLogDto[]> => {
  const payload = await request<AuditLogDto[] | { $values?: AuditLogDto[] }>(
    `/api/auditlogs${buildQuery(params)}`,
  );
  return unwrapCollection(payload);
};

export const getEquipments = async (params: {
  search?: string;
  manufacturerId?: string;
  includeInactive?: boolean;
} = {}): Promise<EquipmentDto[]> => {
  const payload = await request<RawEquipmentDto[] | { $values?: RawEquipmentDto[] }>(
    `/api/equipment${buildQuery(params)}`,
  );
  return unwrapCollection(payload).map(normalizeEquipment);
};

export const getEquipment = async (id: string): Promise<EquipmentDto> =>
  normalizeEquipment(await request<RawEquipmentDto>(`/api/equipment/${id}`));

export const createEquipment = async (
  payload: CreateEquipmentPayload,
): Promise<EquipmentDto> =>
  normalizeEquipment(
    await request<RawEquipmentDto>("/api/equipment", {
      method: "POST",
      ...jsonBody(payload),
    }),
  );

export const updateEquipment = async (
  id: string,
  payload: UpdateEquipmentPayload,
): Promise<EquipmentDto> =>
  normalizeEquipment(
    await request<RawEquipmentDto>(`/api/equipment/${id}`, {
      method: "PUT",
      ...jsonBody(payload),
    }),
  );

export const toggleEquipment = async (id: string): Promise<EquipmentDto> =>
  normalizeEquipment(
    await request<RawEquipmentDto>(`/api/equipment/${id}/toggle`, {
      method: "PATCH",
    }),
  );

export const deleteEquipment = async (id: string): Promise<void> =>
  request<void>(`/api/equipment/${id}`, {
    method: "DELETE",
  });

export const uploadEquipmentPhoto = async (
  equipmentId: string,
  file: File,
  isPrimary: boolean,
): Promise<EquipmentPhotoDto> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("isPrimary", String(isPrimary));
  const response = await authFetch(`/api/equipment/${equipmentId}/photos`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return response.json();
};

export const deleteEquipmentPhoto = async (
  equipmentId: string,
  photoId: string,
): Promise<void> =>
  request<void>(`/api/equipment/${equipmentId}/photos/${photoId}`, { method: "DELETE" });

export const promoteEquipmentPhoto = async (
  equipmentId: string,
  photoId: string,
): Promise<EquipmentPhotoDto> =>
  request<EquipmentPhotoDto>(
    `/api/equipment/${equipmentId}/photos/${photoId}/promote`,
    { method: "PATCH" },
  );

export const getServices = async (params: { equipmentId?: string; technologyId?: string } = {}) => {
  const payload = await request<MaybeCollection<RawService>>(
    `/api/services${buildQuery(params)}`,
  );
  return unwrapCollection(payload).map(normalizeService);
};

export const getService = async (id: string): Promise<ServiceDto> =>
  normalizeService(await request<RawService>(`/api/services/${id}`));

export const createService = async (
  payload: CreateServicePayload,
): Promise<ServiceDto> =>
  normalizeService(
    await request<RawService>("/api/services", {
      method: "POST",
      ...jsonBody(payload),
    }),
  );

/** Pré-visualiza o selo Anatel dos serviços escolhidos (vem do equipamento acreditado). */
export const getNatelPreview = async (serviceIds: string[]): Promise<NatelDto> =>
  request<NatelDto>(`/api/services/natel-preview${buildQuery({ serviceIds })}`);

export const updateService = async (
  id: string,
  payload: UpdateServicePayload,
): Promise<ServiceDto> =>
  normalizeService(
    await request<RawService>(`/api/services/${id}`, {
      method: "PUT",
      ...jsonBody(payload),
    }),
  );

export const deleteService = async (id: string): Promise<void> =>
  request<void>(`/api/services/${id}`, {
    method: "DELETE",
  });

export const getProposals = async (
  params: { includeSuperseded?: boolean; clientId?: string } = {},
): Promise<ProposalDto[]> => {
  const payload = await request<MaybeCollection<RawProposal>>(
    `/api/proposals${buildQuery(params)}`,
  );
  return unwrapCollection(payload).map(normalizeProposal);
};

export const getProposal = async (id: string): Promise<ProposalDto> =>
  normalizeProposal(await request<RawProposal>(`/api/proposals/${id}`));

export const createProposal = async (payload: ProposalPayload): Promise<ProposalDto> =>
  normalizeProposal(
    await request<RawProposal>("/api/proposals", {
      method: "POST",
      ...jsonBody(payload),
    }),
  );

export const getProposalRevisions = async (
  id: string,
): Promise<ProposalRevisionSummaryDto[]> => {
  const payload = await request<MaybeCollection<ProposalRevisionSummaryDto>>(
    `/api/proposals/${id}/revisions`,
  );
  return unwrapCollection(payload).sort((a, b) => a.revision - b.revision);
};

export const createProposalRevision = async (
  id: string,
  payload: ProposalRevisionPayload,
): Promise<ProposalDto> =>
  normalizeProposal(
    await request<RawProposal>(`/api/proposals/${id}/revisions`, {
      method: "POST",
      ...jsonBody(payload),
    }),
  );

export class ProposalLockedError extends Error {
  constructor(
    message: string,
    readonly lock: ProposalEditLockDto | null,
  ) {
    super(message);
    this.name = "ProposalLockedError";
  }
}

/** Assume ou renova a edição da proposta. `force` só tem efeito para Admin. */
export const acquireProposalLock = async (
  id: string,
  force = false,
): Promise<ProposalEditLockDto> => {
  const response = await authFetch(`/api/proposals/${id}/lock`, {
    method: "POST",
    ...jsonBody({ force }),
  });
  if (response.status === 409) {
    const body = await response.json().catch(() => null);
    throw new ProposalLockedError(
      body?.message ?? "Outra pessoa está editando esta proposta.",
      body?.lock ?? null,
    );
  }
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  return response.json();
};

export const releaseProposalLock = async (
  id: string,
  options: { keepalive?: boolean } = {},
): Promise<void> => {
  await authFetch(`/api/proposals/${id}/lock`, {
    method: "DELETE",
    keepalive: options.keepalive,
  }).catch(() => undefined);
};

export const isLockActive = (lock?: ProposalEditLockDto | null, now = Date.now()) =>
  !!lock && new Date(lock.expiresAt).getTime() > now;

/** Aprovação/reprovação registrada pela equipe (Comercial/Admin). O cliente usa o link público. */
export const approveProposal = async (id: string): Promise<ProposalDto> =>
  normalizeProposal(
    await request<RawProposal>(`/api/proposals/${id}/approve`, { method: "POST", ...jsonBody({}) }),
  );

export const rejectProposal = async (id: string): Promise<ProposalDto> =>
  normalizeProposal(
    await request<RawProposal>(`/api/proposals/${id}/reject`, { method: "POST", ...jsonBody({}) }),
  );

// ---- Link público da proposta (cliente responde sem login) -------------------

export interface ProposalShareLinkDto {
  token: string;
  expiresAt: string;
}

export interface PublicProposalServiceDto {
  description: string;
  deadlineDays: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PublicProposalItemDto {
  equipmentName: string;
  equipmentModel: string;
  manufacturerName: string;
  requirement: string;
  scope: string;
  technologyName: string;
  technologyDescription: string;
  equipmentQuantity: number;
  sampleQuantity: number;
  subtotal: number;
  services: PublicProposalServiceDto[];
}

export interface PublicProposalDto {
  displayCode: string;
  isCurrentRevision: boolean;
  status: number | string;
  stage: number | string;
  createdAt: string;
  approvedAt: string | null;
  linkExpiresAt: string;
  canDecide: boolean;
  issuedBy: string;
  issuedByEmail?: string;
  revision?: number;
  maxDeadlineDays?: number;
  notes: string;
  client: ProposalClientSnapshotDto;
  totalPrice: number;
  discountAmount?: number;
  finalPrice?: number;
  paymentTermsText?: string;
  totalEquipmentQuantity: number;
  totalSampleQuantity: number;
  laboratoryName?: string;
  requestedAt?: string | null;
  language?: number;
  resultLanguage?: number;
  deliverables?: number[];
  certificationBodyName?: string;
  certificationBodyReference?: string;
  certificationBodyContactName?: string;
  certificationBodyContactEmail?: string;
  certificationBodyContactPhone?: string;
  items: PublicProposalItemDto[];
}

export const createProposalShareLink = async (id: string): Promise<ProposalShareLinkDto> =>
  request<ProposalShareLinkDto>(`/api/proposals/${id}/share-link`, { method: "POST" });

/** URL que o cliente abre (rota pública do web, fora do login). */
export const buildPublicProposalUrl = (token: string) =>
  `${window.location.origin}/p/${encodeURIComponent(token)}`;

export const getPublicProposal = async (token: string): Promise<PublicProposalDto> =>
  publicRequest<PublicProposalDto>(`/api/public/proposals/${encodeURIComponent(token)}`);

export const decidePublicProposal = async (
  token: string,
  decision: "approve" | "reject",
  decidedBy: string,
): Promise<PublicProposalDto> => {
  const response = await safeFetch(
    `${API_BASE_URL}/api/public/proposals/${encodeURIComponent(token)}/${decision}`,
    { method: "POST", ...jsonBody({ decidedBy }) },
  );
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return response.json();
};

export const deleteProposal = async (id: string): Promise<void> =>
  request<void>(`/api/proposals/${id}`, {
    method: "DELETE",
  });

export const updateProposalStage = async (
  id: string,
  stage: number,
): Promise<ProposalDto> =>
  normalizeProposal(
    await request<RawProposal>(`/api/proposals/${id}/stage`, {
      method: "PUT",
      ...jsonBody({ stage }),
    }),
  );

export const getEntityVersions = async (
  entityName: VersionedEntityName | string,
  entityId: string,
): Promise<EntityVersionDto[]> => {
  const payload = await request<MaybeCollection<EntityVersionDto>>(
    `/api/versions${buildQuery({ entityName, entityId })}`,
  );
  return unwrapCollection(payload).sort((a, b) => b.version - a.version);
};

export const getUsers = async (): Promise<UserDto[]> => {
  const payload = await request<UserDto[] | { $values?: UserDto[] }>("/api/users");
  return unwrapCollection(payload);
};

export const getUserById = async (id: string): Promise<UserDto> =>
  request<UserDto>(`/api/users/${id}`);

export const updateUser = async (
  id: string,
  payload: UpdateUserPayload,
): Promise<UserDto> =>
  request<UserDto>(`/api/users/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const deleteUser = async (id: string): Promise<void> =>
  request<void>(`/api/users/${id}`, {
    method: "DELETE",
  });

// ---------------------------------------------------------------------------
// Listagem gerencial, exportação e painéis por perfil
// (docs/superpowers/specs/2026-11-05-dashboards-por-perfil.md)
// ---------------------------------------------------------------------------

/** Filtros compartilhados por /api/proposals/list, /export e /api/dashboard/{commercial,engineering}. */
export interface ProposalFilters {
  clientId?: string;
  userId?: string;
  status?: number[];
  stage?: number[];
  /** yyyy-MM-dd (Brasília), inclusivo. */
  from?: string;
  /** yyyy-MM-dd (Brasília), inclusivo. */
  to?: string;
  /** year (+month) tem precedência sobre from/to no backend. */
  year?: number;
  month?: number;
  search?: string;
  equipmentId?: string;
  laboratoryId?: string;
  certificationBodyId?: string;
  /** Propostas que têm todos os entregáveis informados. */
  deliverable?: number[];
  includeSuperseded?: boolean;
}

export const PROPOSAL_SORT_KEYS = [
  "createdAt",
  "client",
  "value",
  "status",
  "code",
  "delivery",
  "quantity",
] as const;

export type ProposalSortKey = (typeof PROPOSAL_SORT_KEYS)[number];
export type ProposalSort = ProposalSortKey | `-${ProposalSortKey}`;

export const DEFAULT_PROPOSAL_SORT: ProposalSort = "-createdAt";

export interface ProposalListParams extends ProposalFilters {
  page?: number;
  pageSize?: number;
  sort?: ProposalSort;
}

export interface ProposalListTotalsDto {
  count: number;
  issued: number;
  approved: number;
  rejected: number;
  totalEquipmentQuantity: number;
  totalSampleQuantity: number;
  engineerHours: number;
  technicianHours: number;
  /** Omitido para Engenheiro. Soma dos valores cheios. */
  totalPrice?: number;
  /** Omitido para Engenheiro. Soma dos valores finais (com desconto). */
  finalPrice?: number;
  /** Omitido para Engenheiro. Soma dos valores finais das aprovadas. */
  approvedPrice?: number;
}

export interface ProposalListItemDto {
  id: string;
  code: string;
  revision: number;
  displayCode: string;
  isCurrentRevision: boolean;
  clientId: string;
  clientName: string;
  clientTradeName: string;
  clientCnpj: string;
  clientCity: string;
  clientState: string;
  contactName: string;
  userId: string;
  userName: string;
  status: number;
  stage: number;
  createdAt: string;
  updatedAt: string | null;
  approvedAt: string | null;
  itemsCount: number;
  totalEquipmentQuantity: number;
  totalSampleQuantity: number;
  engineerHours: number;
  technicianHours: number;
  maxDeadlineDays: number;
  /** Aprovação + maior prazo dos serviços (dias corridos). */
  expectedDeliveryAt: string | null;
  /** Dias desde a emissão (até a decisão, se decidida). */
  ageDays: number;
  natelClassification?: number | null;
  hasNatelSeal?: boolean;
  laboratoryName?: string;
  certificationBodyName?: string;
  deliverables?: number[];
  requestedAt?: string | null;
  responseDays?: number | null;
  /** Omitido para Engenheiro. */
  totalPrice?: number;
  /** Omitido para Engenheiro. Valor com desconto. */
  finalPrice?: number;
  /** Nome de quem está editando a revisão atual. */
  editingByUserName?: string | null;
}

export interface ProposalListResponseDto {
  items: ProposalListItemDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totals: ProposalListTotalsDto;
}

export interface DashboardPeriodDto {
  from: string | null;
  to: string | null;
  label: string;
}

export interface DashboardCountItemDto {
  key: number;
  label: string;
  count: number;
}

export interface CommercialKpisDto {
  totalProposals: number;
  issued: number;
  approved: number;
  rejected: number;
  /** 0–100: aprovadas / (aprovadas + reprovadas). */
  conversionRate: number;
  totalValue: number;
  approvedValue: number;
  pipelineValue: number;
  rejectedValue: number;
  averageTicket: number;
  averageDaysToDecision: number;
  /** Média de dias entre solicitação e emissão; null sem dados. */
  averageResponseDays?: number | null;
  activeClients: number;
  totalEquipmentQuantity: number;
}

export interface CommercialMonthDto {
  month: string;
  label: string;
  issued: number;
  approved: number;
  rejected: number;
  issuedValue: number;
  approvedValue: number;
}

export interface CommercialTopClientDto {
  clientId: string;
  clientName: string;
  proposals: number;
  approved: number;
  conversionRate: number;
  totalValue: number;
  approvedValue: number;
  lastProposalAt: string | null;
}

export interface CommercialTopEquipmentDto {
  equipmentId: string;
  equipmentName: string;
  manufacturerName: string;
  proposals: number;
  quantity: number;
  totalValue: number;
}

export interface CommercialFollowUpDto {
  id: string;
  displayCode: string;
  clientId: string;
  clientName: string;
  contactName: string;
  userName: string;
  stage: number;
  createdAt: string;
  daysOpen: number;
  /** Valor cheio. */
  totalPrice: number;
  /** Valor com desconto. */
  finalPrice?: number;
}

export interface CommercialUserPerformanceDto {
  userId: string;
  userName: string;
  proposals: number;
  approved: number;
  rejected: number;
  conversionRate: number;
  totalValue: number;
  approvedValue: number;
}

export interface CommercialDashboardDto {
  period: DashboardPeriodDto;
  kpis: CommercialKpisDto;
  /** Período anterior de mesmo tamanho; null sem filtro de data. */
  previousKpis: CommercialKpisDto | null;
  monthly: CommercialMonthDto[];
  byStatus: DashboardCountItemDto[];
  byStage: DashboardCountItemDto[];
  topClients: CommercialTopClientDto[];
  topEquipments: CommercialTopEquipmentDto[];
  followUps: CommercialFollowUpDto[];
  /** Só Admin. */
  byUser: CommercialUserPerformanceDto[] | null;
}

/** Painel de engenharia: nenhum campo monetário. */
export interface EngineeringKpisDto {
  openExecution: number;
  awaitingStart: number;
  inExecution: number;
  overdue: number;
  dueNext7Days: number;
  approvedInPeriod: number;
  completedInPeriod: number;
  openEngineerHours: number;
  openTechnicianHours: number;
  openEquipmentQuantity: number;
  openSampleQuantity: number;
  pendingTechnicalAnalysis: number;
}

export interface EngineeringMonthDto {
  month: string;
  label: string;
  approved: number;
  engineerHours: number;
  technicianHours: number;
  equipmentQuantity: number;
  sampleQuantity: number;
}

export interface EngineeringQueueItemDto {
  id: string;
  displayCode: string;
  clientId: string;
  clientName: string;
  stage: number;
  approvedAt: string | null;
  expectedDeliveryAt: string | null;
  /** Negativo = atrasada. */
  daysRemaining: number | null;
  itemsCount: number;
  equipmentQuantity: number;
  sampleQuantity: number;
  engineerHours: number;
  technicianHours: number;
  deliverables?: number[];
}

export interface EngineeringTopEquipmentDto {
  equipmentId: string;
  equipmentName: string;
  manufacturerName: string;
  proposals: number;
  quantity: number;
  samples: number;
}

export interface EngineeringTechnologyDto {
  technologyName: string;
  items: number;
  quantity: number;
}

export interface EngineeringCatalogDto {
  activeEquipments: number;
  inactiveEquipments: number;
  services: number;
  /** Serviços sem horas de engenheiro e de técnico. */
  servicesWithoutHours: { id: string; name: string }[];
  equipmentsWithoutServices: { id: string; name: string }[];
}

export interface EngineeringDashboardDto {
  period: DashboardPeriodDto;
  kpis: EngineeringKpisDto;
  byStage: DashboardCountItemDto[];
  monthly: EngineeringMonthDto[];
  queue: EngineeringQueueItemDto[];
  topEquipments: EngineeringTopEquipmentDto[];
  technologies: EngineeringTechnologyDto[];
  catalog: EngineeringCatalogDto;
}

export const formatNumber = (value: number | null | undefined, maximumFractionDigits = 0) =>
  Number(value ?? 0).toLocaleString("pt-BR", { maximumFractionDigits });

export const formatPercent = (value: number | null | undefined) =>
  `${Number(value ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/** Formata "yyyy-MM-dd" (ou ISO com hora) como dd/MM/yyyy sem deslocar o fuso. */
export const formatDay = (value?: string | null) => {
  if (!value) return "-";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match && (value.length === 10 || !/[zZ]|[+-]\d{2}:?\d{2}$/.test(value))) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return formatDate(value);
};

export const getProposalList = async (
  params: ProposalListParams = {},
): Promise<ProposalListResponseDto> => {
  const payload = await request<
    Omit<ProposalListResponseDto, "items"> & { items?: MaybeCollection<ProposalListItemDto> }
  >(`/api/proposals/list${buildQuery(params)}`);

  return { ...payload, items: unwrapCollection(payload.items) };
};

const readDownloadFileName = (response: Response, fallback: string) => {
  const header = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // fall through to the plain filename
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || fallback;
};

/** Baixa o CSV (Excel pt-BR) da listagem filtrada. Sem paginação. */
export const exportProposals = async (
  params: ProposalFilters & { sort?: ProposalSort } = {},
): Promise<void> => {
  const response = await authFetch(`/api/proposals/export${buildQuery(params)}`);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const today = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const fallback = `propostas-${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(
    today.getDate(),
  )}.csv`;
  const fileName = readDownloadFileName(response, fallback);

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Comercial e Admin. Engenheiro recebe 403 — não chamar. */
export const getCommercialDashboard = async (
  filters: ProposalFilters = {},
): Promise<CommercialDashboardDto> => {
  const payload = await request<CommercialDashboardDto>(
    `/api/dashboard/commercial${buildQuery(filters)}`,
  );

  return {
    ...payload,
    monthly: unwrapCollection(payload.monthly),
    byStatus: unwrapCollection(payload.byStatus),
    byStage: unwrapCollection(payload.byStage),
    topClients: unwrapCollection(payload.topClients),
    topEquipments: unwrapCollection(payload.topEquipments),
    followUps: unwrapCollection(payload.followUps),
    byUser: payload.byUser ? unwrapCollection(payload.byUser) : null,
  };
};

/** Engenheiro e Admin. Comercial recebe 403 — não chamar. */
export const getEngineeringDashboard = async (
  filters: ProposalFilters = {},
): Promise<EngineeringDashboardDto> => {
  const payload = await request<EngineeringDashboardDto>(
    `/api/dashboard/engineering${buildQuery(filters)}`,
  );

  return {
    ...payload,
    byStage: unwrapCollection(payload.byStage),
    monthly: unwrapCollection(payload.monthly),
    queue: unwrapCollection(payload.queue),
    topEquipments: unwrapCollection(payload.topEquipments),
    technologies: unwrapCollection(payload.technologies),
    catalog: {
      ...payload.catalog,
      servicesWithoutHours: unwrapCollection(payload.catalog?.servicesWithoutHours),
      equipmentsWithoutServices: unwrapCollection(payload.catalog?.equipmentsWithoutServices),
    },
  };
};

// ---- Documento da proposta ("Gerar proposta") e modelo de texto ------------------

export interface DocumentSignatoryDto {
  name: string;
  title: string;
  registration: string;
}

export interface DocumentClauseDto {
  /** Identificador estável: o ajuste por proposta se refere a ele. */
  id: string;
  title: string;
  text: string;
  /** Obrigatória: o comercial não consegue desligar nem alterar nas propostas. */
  isRequired: boolean;
  isEnabledByDefault: boolean;
}

export interface DocumentTextSetDto {
  intro: string;
  anatelNotice: string;
  closing: string;
  clauses: DocumentClauseDto[];
}

/** Dados da empresa emissora que aparecem no cabeçalho do documento. */
export interface DocumentCompanyFields {
  legalName: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  accreditation: string;
  validityDays: number;
}

export interface ProposalDocumentTemplateDto extends DocumentCompanyFields {
  /** Hash da logo congelado na proposta. */
  logoSha256: string;
  /** Imagem da logo (data URL), preenchida pela API a partir do hash. */
  logoDataUrl: string;
  /** Hash da imagem do selo Anatel congelado na proposta (vazio em documentos congelados antes do selo existir). */
  sealSha256: string;
  /** Imagem do selo (data URL), preenchida pela API só quando a proposta inclui o Selo Anatel e o modelo tem imagem. */
  sealDataUrl: string;
  /** Hash da imagem do selo Inmetro congelado na proposta (vazio em documentos congelados antes do selo Inmetro existir). */
  inmetroSealSha256: string;
  /** Imagem do selo Inmetro (data URL), preenchida pela API só quando a proposta inclui o Selo Inmetro e o modelo tem imagem. */
  inmetroSealDataUrl: string;
  /** Mostra só a imagem dos selos (Anatel e Inmetro): sem o texto do selo e sem o aviso da homologação Anatel. Só vale com imagem de selo. */
  sealImageOnly: boolean;
  texts: DocumentTextSetDto;
  signatories: DocumentSignatoryDto[];
}

export interface DocumentOverrideClauseDto {
  id: string;
  title: string;
  text: string;
  enabled: boolean;
  /** Criada só para esta proposta. */
  isCustom: boolean;
}

/** Ajustes do comercial numa proposta. Campo nulo = vale o texto do modelo. */
export interface ProposalDocumentOverrideDto {
  intro: string | null;
  anatelNotice: string | null;
  closing: string | null;
  clauses: DocumentOverrideClauseDto[] | null;
  updatedAt: string | null;
  updatedByName: string;
}

export type SaveProposalDocumentOverridePayload = Pick<
  ProposalDocumentOverrideDto,
  "intro" | "anatelNotice" | "closing" | "clauses"
>;

export interface ProposalDocumentDto {
  proposalId: string;
  proposal: PublicProposalDto;
  template: ProposalDocumentTemplateDto;
  override: ProposalDocumentOverrideDto | null;
  /** false: prévia com os textos atuais. true: textos congelados na proposta. */
  isFrozen: boolean;
  frozenAt: string | null;
  isConfigured: boolean;
  /** yyyy-MM-dd */
  validUntil: string;
  generatedCount: number;
  lastGeneratedAt: string | null;
  lastGeneratedBy: string;
  /** Só a revisão atual, ainda emitida e com o link ainda não enviado ao cliente, aceita ajustes e troca de textos. */
  canRefresh: boolean;
  /** O link desta revisão já foi enviado ao cliente: o texto só muda com uma revisão nova. */
  isShared: boolean;
  /** Campos que os textos podem usar entre chaves ({cliente}, {validade}...). */
  allowedTokens: string[];
  templateChangedSinceFrozen: boolean;
}

export interface ProposalDocumentSettingsDto extends DocumentCompanyFields {
  texts: { pt: DocumentTextSetDto; en: DocumentTextSetDto };
  signatories: DocumentSignatoryDto[];
  logoDataUrl: string;
  /** Imagem do selo Anatel (data URL), ou vazio. */
  sealDataUrl: string;
  /** Imagem do selo Inmetro (data URL), ou vazio. */
  inmetroSealDataUrl: string;
  /** Mostra só a imagem dos selos (vale para o Anatel e o Inmetro). A API recusa (400) quando nenhum dos dois tem imagem. */
  sealImageOnly: boolean;
  isConfigured: boolean;
  isSaved: boolean;
  version: number;
  updatedAt: string | null;
  updatedByName: string;
  allowedTokens: string[];
  defaultTexts: { pt: DocumentTextSetDto; en: DocumentTextSetDto };
  defaultValidityDays: number;
}

export type SaveProposalDocumentSettingsPayload = Pick<
  ProposalDocumentSettingsDto,
  | "legalName" | "tradeName" | "cnpj" | "stateRegistration" | "address" | "phone" | "email" | "website"
  | "accreditation" | "validityDays" | "texts" | "signatories" | "sealImageOnly"
> & { version: number | null };

/** Conteúdo de uma versão do modelo (a logo e os selos entram só pelo hash). Versões antigas não têm os campos dos selos. */
export interface ProposalDocumentVersionSnapshot extends DocumentCompanyFields {
  version: number;
  texts: { pt: DocumentTextSetDto; en: DocumentTextSetDto };
  signatories: DocumentSignatoryDto[];
  logoSha256: string;
  sealSha256?: string;
  inmetroSealSha256?: string;
  sealImageOnly?: boolean;
}

export interface ProposalDocumentVersionDto {
  version: number;
  changedByUserName: string;
  changedAt: string;
  snapshot: ProposalDocumentVersionSnapshot;
}

/**
 * Modelo atual da empresa (sem imagens), com os textos nos dois idiomas. Comercial e Admin leem; só o Admin edita.
 * Serve para ajustar textos e cláusulas ao criar ou revisar uma proposta.
 */
export interface ProposalDocumentModelDto extends DocumentCompanyFields {
  texts: { pt: DocumentTextSetDto; en: DocumentTextSetDto };
  signatories: DocumentSignatoryDto[];
  /** false: o Admin ainda não informou razão social e CNPJ; valem os textos padrão do sistema. */
  isConfigured: boolean;
  allowedTokens: string[];
}

export const getProposalDocumentModel = async (): Promise<ProposalDocumentModelDto> =>
  request<ProposalDocumentModelDto>("/api/proposal-document-template");

export const getProposalDocument = async (id: string): Promise<ProposalDocumentDto> =>
  request<ProposalDocumentDto>(`/api/proposals/${id}/document`);

export const generateProposalDocument = async (id: string, refresh = false): Promise<ProposalDocumentDto> =>
  request<ProposalDocumentDto>(`/api/proposals/${id}/document/generate`, {
    method: "POST",
    ...jsonBody({ refresh }),
  });

export const saveProposalDocumentOverride = async (
  id: string,
  payload: SaveProposalDocumentOverridePayload,
): Promise<ProposalDocumentDto> =>
  request<ProposalDocumentDto>(`/api/proposals/${id}/document/content`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const resetProposalDocumentOverride = async (id: string): Promise<ProposalDocumentDto> =>
  request<ProposalDocumentDto>(`/api/proposals/${id}/document/content`, { method: "DELETE" });

export const getPublicProposalDocument = async (token: string): Promise<ProposalDocumentDto> =>
  publicRequest<ProposalDocumentDto>(`/api/public/proposals/${encodeURIComponent(token)}/document`);

/** O cliente baixou o PDF: registra na linha do tempo (a API ignora repetições em poucos minutos). */
export const registerPublicDocumentDownload = async (token: string, name?: string): Promise<void> => {
  await safeFetch(`${API_BASE_URL}/api/public/proposals/${encodeURIComponent(token)}/document/downloaded`, {
    method: "POST",
    ...jsonBody({ decidedBy: name }),
  }).catch(() => undefined);
};

export const getProposalDocumentSettings = async (): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>("/api/proposal-document-settings");

export const saveProposalDocumentSettings = async (
  payload: SaveProposalDocumentSettingsPayload,
): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>("/api/proposal-document-settings", {
    method: "PUT",
    ...jsonBody(payload),
  });

export const getProposalDocumentVersions = async (): Promise<ProposalDocumentVersionDto[]> =>
  request<ProposalDocumentVersionDto[]>("/api/proposal-document-settings/versions");

export const restoreProposalDocumentSettings = async (
  version: number,
  currentVersion: number | null,
): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>("/api/proposal-document-settings/restore", {
    method: "POST",
    ...jsonBody({ version, currentVersion }),
  });

export const uploadProposalDocumentLogo = async (
  file: Blob,
  fileName: string,
  version: number | null,
): Promise<ProposalDocumentSettingsDto> => {
  const formData = new FormData();
  formData.append("file", file, fileName);
  return request<ProposalDocumentSettingsDto>(
    `/api/proposal-document-settings/logo${buildQuery({ version })}`,
    { method: "PUT", body: formData },
  );
};

export const removeProposalDocumentLogo = async (version: number | null): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>(`/api/proposal-document-settings/logo${buildQuery({ version })}`, {
    method: "DELETE",
  });

export const uploadProposalDocumentSeal = async (
  file: Blob,
  fileName: string,
  version: number | null,
): Promise<ProposalDocumentSettingsDto> => {
  const formData = new FormData();
  formData.append("file", file, fileName);
  return request<ProposalDocumentSettingsDto>(
    `/api/proposal-document-settings/seal${buildQuery({ version })}`,
    { method: "PUT", body: formData },
  );
};

/** Remove a imagem do selo Anatel; a API desliga "mostrar só a imagem" se não sobrar imagem de selo. */
export const removeProposalDocumentSeal = async (version: number | null): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>(`/api/proposal-document-settings/seal${buildQuery({ version })}`, {
    method: "DELETE",
  });

export const uploadProposalDocumentInmetroSeal = async (
  file: Blob,
  fileName: string,
  version: number | null,
): Promise<ProposalDocumentSettingsDto> => {
  const formData = new FormData();
  formData.append("file", file, fileName);
  return request<ProposalDocumentSettingsDto>(
    `/api/proposal-document-settings/inmetro-seal${buildQuery({ version })}`,
    { method: "PUT", body: formData },
  );
};

/** Remove a imagem do selo Inmetro; a API desliga "mostrar só a imagem" se não sobrar imagem de selo. */
export const removeProposalDocumentInmetroSeal = async (version: number | null): Promise<ProposalDocumentSettingsDto> =>
  request<ProposalDocumentSettingsDto>(`/api/proposal-document-settings/inmetro-seal${buildQuery({ version })}`, {
    method: "DELETE",
  });

// --- Relatório por cliente e analytics --------------------------------------
// Campos de valor chegam nulos/ausentes para o Engenheiro (o backend omite).

export interface ClientReportDto {
  clientId: string;
  clientName: string;
  cnpj: string;
  totalSpent?: number | null;
  averageTimeDays: number;
  totalProposals: number;
  sentProposals: number;
  approvedProposals: number;
  rejectedProposals: number;
  approvalRate: number;
  lastProposalAt?: string | null;
}

export interface AnalyticsRange {
  from?: string;
  to?: string;
}

export type AnalyticsPeriod = "day" | "week" | "month";

export interface AnalyticsStatusItemDto {
  status: number;
  label: string;
  count: number;
  totalValue?: number | null;
}

export interface AnalyticsRevenuePeriodDto {
  periodStart: string;
  label: string;
  approvedCount: number;
  revenue?: number | null;
}

export interface AnalyticsTopClientDto {
  clientId: string;
  clientName: string;
  proposalCount: number;
  approvedCount: number;
  approvedRevenue?: number | null;
}

export interface AnalyticsTopServiceDto {
  serviceId: string;
  description: string;
  type: number;
  proposalCount: number;
  quantity: number;
  approvedCount: number;
  totalValue?: number | null;
  approvedValue?: number | null;
}

export interface AnalyticsDealTimeDto {
  approvedCount: number;
  averageDays?: number | null;
  medianDays?: number | null;
  minDays?: number | null;
  maxDays?: number | null;
}

export const getClientReport = async (range: AnalyticsRange & { clientId?: string } = {}) =>
  unwrapCollection(await request<MaybeCollection<ClientReportDto>>(`/api/reports/clients${buildQuery(range)}`));

export const getProposalsByStatus = async (range: AnalyticsRange = {}) =>
  unwrapCollection(
    await request<MaybeCollection<AnalyticsStatusItemDto>>(`/api/analytics/proposals-by-status${buildQuery(range)}`),
  );

export const getRevenueByPeriod = async (period: AnalyticsPeriod, range: AnalyticsRange = {}) =>
  unwrapCollection(
    await request<MaybeCollection<AnalyticsRevenuePeriodDto>>(
      `/api/analytics/revenue-by-period${buildQuery({ period, ...range })}`,
    ),
  );

export const getTopClients = async (range: AnalyticsRange = {}, limit = 10) =>
  unwrapCollection(
    await request<MaybeCollection<AnalyticsTopClientDto>>(`/api/analytics/top-clients${buildQuery({ limit, ...range })}`),
  );

export const getTopServices = async (range: AnalyticsRange = {}, limit = 10) =>
  unwrapCollection(
    await request<MaybeCollection<AnalyticsTopServiceDto>>(`/api/analytics/top-services${buildQuery({ limit, ...range })}`),
  );

export const getAverageDealTime = async (range: AnalyticsRange = {}) =>
  request<AnalyticsDealTimeDto>(`/api/analytics/average-deal-time${buildQuery(range)}`);
