import { authFetch, safeFetch } from "@/lib/auth";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export interface ManufacturerDto {
  id: string;
  name: string;
}

export interface CriticalAnalysisDto {
  id: string;
  title: string;
  content: string;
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
  CriticalAnalysis: "CriticalAnalysis",
  Client: "Client",
  Proposal: "Proposal",
  User: "User",
} as const;

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  [AUDIT_ENTITIES.Equipment]: "Equipamento",
  [AUDIT_ENTITIES.Service]: "Serviço",
  [AUDIT_ENTITIES.Manufacturer]: "Fabricante",
  [AUDIT_ENTITIES.CriticalAnalysis]: "Análise Crítica",
  [AUDIT_ENTITIES.Client]: "Cliente",
  [AUDIT_ENTITIES.Proposal]: "Proposta",
  [AUDIT_ENTITIES.User]: "Usuário",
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

export interface EquipmentDto {
  id: string;
  name: string;
  manufacturerId: string;
  model: string;
  technology: string;
  requirement: string;
  scope: string;
  criticalAnalysisId: string;
  isActive: boolean;
  photos?: EquipmentPhotoDto[];
}

type RawEquipmentDto = Omit<EquipmentDto, "photos"> & {
  photos?: EquipmentPhotoDto[] | { $values?: EquipmentPhotoDto[] };
};

export interface CreateEquipmentPayload {
  name: string;
  manufacturerId: string;
  model: string;
  technology: string;
  requirement: string;
  scope: string;
  criticalAnalysisId: string;
  isActive: boolean;
}

export type UpdateEquipmentPayload = CreateEquipmentPayload;

export interface ServiceDto {
  id: string;
  equipmentId: string;
  description: string;
  price: number;
  basePrice: number;
  financialPrice: number;
  commercialPrice: number;
  commercialWeight: number;
  deadlineDays: number;
  type: number | string;
  roleHours: ServiceRoleHourDto[];
}

export interface ServiceRoleHourDto {
  id?: string;
  serviceId?: string;
  role: string;
  hours: number;
  hourlyRate: number;
  basePrice?: number;
}

export interface ClientDto {
  id: string;
  name: string;
  cnpj: string;
  email: string;
  phone: string;
  address: string;
  contacts: ContactDto[];
}

export interface ContactDto {
  id: string;
  companyId: string;
  name: string;
  email: string;
  phone: string;
  role: string;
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

export interface CreateServicePayload {
  equipmentId: string;
  description: string;
  price: number;
  financialPrice?: number;
  commercialPrice?: number;
  commercialWeight?: number;
  deadlineDays: number;
  type: number;
  roleHours?: ServiceRoleHourPayload[];
}

export type ServiceRoleHourPayload = Omit<ServiceRoleHourDto, "id" | "serviceId" | "basePrice">;

export interface UpdateServicePayload {
  description: string;
  price: number;
  financialPrice?: number;
  commercialPrice?: number;
  commercialWeight?: number;
  deadlineDays: number;
  type: number;
  roleHours?: ServiceRoleHourPayload[];
}

export interface CreateClientPayload {
  name: string;
  cnpj: string;
  email: string;
  phone: string;
  address: string;
  contacts?: ContactPayload[];
}

export type ContactPayload = Omit<ContactDto, "id" | "companyId">;

export type UpdateClientPayload = CreateClientPayload;

export interface CreateManufacturerPayload {
  name: string;
}

export type UpdateManufacturerPayload = CreateManufacturerPayload;

export interface CreateCriticalAnalysisPayload {
  title: string;
  content: string;
}

export type UpdateCriticalAnalysisPayload = CreateCriticalAnalysisPayload;

export interface ProposalServiceDto {
  serviceId: string;
  priceAtTime: number;
  basePriceAtTime?: number;
  financialPriceAtTime?: number;
  commercialPriceAtTime?: number;
  commercialWeightAtTime?: number;
}

export interface ProposalDto {
  id: string;
  clientId: string;
  code: string;
  userId: string;
  status: number | string;
  stage: number | string;
  totalPrice: number;
  createdAt: string;
  updatedAt?: string | null;
  approvedAt?: string | null;
  items: ProposalServiceDto[];
}

export interface CreateProposalPayload {
  clientId: string;
  userId?: string;
  serviceIds: string[];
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

export interface DashboardStatusItemDto {
  status: number;
  label: string;
  count: number;
  revenue: number;
}

export interface DashboardMonthItemDto {
  month: string;
  count: number;
  revenue: number;
}

export interface DashboardManufacturerItemDto {
  manufacturerId: string;
  manufacturerName: string;
  totalEquipments: number;
  activeEquipments: number;
}

export interface DashboardRecentProposalDto {
  id: string;
  clientId: string;
  clientName: string;
  userId: string;
  userName: string;
  status: number;
  totalPrice: number;
  createdAt: string;
  itemsCount: number;
  code: string;
}

export interface DashboardSummaryDto {
  totalProposals: number;
  issuedProposals: number;
  approvedProposals: number;
  rejectedProposals: number;
  totalRevenue: number;
  approvedRevenue: number;
  averageTicket: number;
  totalClients: number;
  totalServices: number;
  internalServices: number;
  statusBreakdown: DashboardStatusItemDto[];
  monthlyRevenue: DashboardMonthItemDto[];
  equipmentsByManufacturer: DashboardManufacturerItemDto[];
  recentProposals: DashboardRecentProposalDto[];
}

export interface ClientReportDto {
  clientId: string;
  clientName: string;
  cnpj: string;
  totalSpent: number;
  averageTimeDays: number;
  totalProposals: number;
  sentProposals: number;
  approvedProposals: number;
  rejectedProposals: number;
  approvalRate: number;
  lastProposalAt?: string | null;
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

const readErrorMessage = async (response: Response) => {
  try {
    const body = await response.json();
    return body?.message ?? body?.title ?? "Não foi possível concluir a operação.";
  } catch {
    return "Não foi possível concluir a operação.";
  }
};

const unwrapCollection = <T>(payload: T[] | { $values?: T[] } | null): T[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload?.$values ?? [];
};

const buildQuery = (params: Record<string, string | number | boolean | undefined>) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await authFetch(path, init);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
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

export const getDashboardSummary = async (
  params: { month?: number; year?: number } = {},
): Promise<DashboardSummaryDto> => {
  const payload = await request<DashboardSummaryDto & {
    statusBreakdown?: DashboardStatusItemDto[] | { $values?: DashboardStatusItemDto[] };
    monthlyRevenue?: DashboardMonthItemDto[] | { $values?: DashboardMonthItemDto[] };
    equipmentsByManufacturer?:
      | DashboardManufacturerItemDto[]
      | { $values?: DashboardManufacturerItemDto[] };
    recentProposals?: DashboardRecentProposalDto[] | { $values?: DashboardRecentProposalDto[] };
  }>(`/api/dashboard/summary${buildQuery(params)}`);

  return {
    ...payload,
    statusBreakdown: unwrapCollection(payload.statusBreakdown ?? []),
    monthlyRevenue: unwrapCollection(payload.monthlyRevenue ?? []),
    equipmentsByManufacturer: unwrapCollection(payload.equipmentsByManufacturer ?? []),
    recentProposals: unwrapCollection(payload.recentProposals ?? []),
  };
};

export const getClientReports = async (params: {
  clientId?: string;
  from?: string;
  to?: string;
} = {}): Promise<ClientReportDto[]> => {
  const payload = await request<ClientReportDto[] | { $values?: ClientReportDto[] }>(
    `/api/reports/clients${buildQuery(params)}`,
  );
  return unwrapCollection(payload);
};

export const getClients = async (): Promise<ClientDto[]> => {
  const payload = await request<ClientDto[] | { $values?: ClientDto[] }>("/api/clients");
  return unwrapCollection(payload);
};

export const getClient = async (id: string): Promise<ClientDto> =>
  request<ClientDto>(`/api/clients/${id}`);

export const createClient = async (payload: CreateClientPayload): Promise<ClientDto> =>
  request<ClientDto>("/api/clients", {
    method: "POST",
    ...jsonBody(payload),
  });

export const updateClient = async (
  id: string,
  payload: UpdateClientPayload,
): Promise<ClientDto> =>
  request<ClientDto>(`/api/clients/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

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

export const getCriticalAnalyses = async (): Promise<CriticalAnalysisDto[]> => {
  const payload = await request<CriticalAnalysisDto[] | { $values?: CriticalAnalysisDto[] }>(
    "/api/criticalanalyses",
  );
  return unwrapCollection(payload);
};

export const createCriticalAnalysis = async (
  payload: CreateCriticalAnalysisPayload,
): Promise<CriticalAnalysisDto> =>
  request<CriticalAnalysisDto>("/api/criticalanalyses", {
    method: "POST",
    ...jsonBody(payload),
  });

export const getCriticalAnalysis = async (id: string): Promise<CriticalAnalysisDto> =>
  request<CriticalAnalysisDto>(`/api/criticalanalyses/${id}`);

export const updateCriticalAnalysis = async (
  id: string,
  payload: UpdateCriticalAnalysisPayload,
): Promise<CriticalAnalysisDto> =>
  request<CriticalAnalysisDto>(`/api/criticalanalyses/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const deleteCriticalAnalysis = async (id: string): Promise<void> =>
  request<void>(`/api/criticalanalyses/${id}`, {
    method: "DELETE",
  });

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
  return unwrapCollection(payload).map((item) => ({
    ...item,
    photos: unwrapCollection(item.photos ?? []),
  }));
};

export const getEquipment = async (id: string): Promise<EquipmentDto> => {
  const raw = await request<RawEquipmentDto>(`/api/equipment/${id}`);
  return { ...raw, photos: unwrapCollection(raw.photos ?? []) };
};

export const createEquipment = async (
  payload: CreateEquipmentPayload,
): Promise<EquipmentDto> =>
  request<EquipmentDto>("/api/equipment", {
    method: "POST",
    ...jsonBody(payload),
  });

export const updateEquipment = async (
  id: string,
  payload: UpdateEquipmentPayload,
): Promise<EquipmentDto> =>
  request<EquipmentDto>(`/api/equipment/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const toggleEquipment = async (id: string): Promise<EquipmentDto> =>
  request<EquipmentDto>(`/api/equipment/${id}/toggle`, {
    method: "PATCH",
  });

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

export const getServices = async (params: { equipmentId?: string } = {}) => {
  const payload = await request<ServiceDto[] | { $values?: ServiceDto[] }>(
    `/api/services${buildQuery(params)}`,
  );
  return unwrapCollection(payload);
};

export const getService = async (id: string): Promise<ServiceDto> =>
  request<ServiceDto>(`/api/services/${id}`);

export const createService = async (
  payload: CreateServicePayload,
): Promise<ServiceDto> =>
  request<ServiceDto>("/api/services", {
    method: "POST",
    ...jsonBody(payload),
  });

export const updateService = async (
  id: string,
  payload: UpdateServicePayload,
): Promise<ServiceDto> =>
  request<ServiceDto>(`/api/services/${id}`, {
    method: "PUT",
    ...jsonBody(payload),
  });

export const deleteService = async (id: string): Promise<void> =>
  request<void>(`/api/services/${id}`, {
    method: "DELETE",
  });

export const getProposals = async (): Promise<ProposalDto[]> => {
  const payload = await request<ProposalDto[] | { $values?: ProposalDto[] }>(
    "/api/proposals",
  );
  return unwrapCollection(payload);
};

export const getProposal = async (id: string): Promise<ProposalDto> =>
  request<ProposalDto>(`/api/proposals/${id}`);

export const createProposal = async (
  payload: CreateProposalPayload,
): Promise<ProposalDto> =>
  request<ProposalDto>("/api/proposals", {
    method: "POST",
    ...jsonBody(payload),
  });

export const approveProposal = async (
  id: string,
  clientId: string,
): Promise<ProposalDto> =>
  request<ProposalDto>(`/api/proposals/${id}/approve`, {
    method: "POST",
    ...jsonBody({ clientId }),
  });

export const rejectProposal = async (
  id: string,
  clientId: string,
): Promise<ProposalDto> =>
  request<ProposalDto>(`/api/proposals/${id}/reject`, {
    method: "POST",
    ...jsonBody({ clientId }),
  });

export const deleteProposal = async (id: string): Promise<void> =>
  request<void>(`/api/proposals/${id}`, {
    method: "DELETE",
  });

export const updateProposalStage = async (
  id: string,
  stage: number,
): Promise<ProposalDto> =>
  request<ProposalDto>(`/api/proposals/${id}/stage`, {
    method: "PUT",
    ...jsonBody({ stage }),
  });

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
