import { authFetch } from "@/lib/auth";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export interface EquipmentDto {
  id: string;
  name: string;
  manufacturerId: string;
  model: string;
  requirement: string;
  scope: string;
  isActive: boolean;
}

export interface CreateEquipmentPayload {
  name: string;
  manufacturerId: string;
  model: string;
  requirement: string;
  scope: string;
  isActive: boolean;
}

export interface ServiceDto {
  id: string;
  equipmentId: string;
  description: string;
  price: number;
  deadlineDays: number;
  type: number | string;
}

export interface ClientDto {
  id: string;
  name: string;
  cnpj: string;
  email: string;
  phone: string;
  address: string;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface CreateServicePayload {
  equipmentId: string;
  description: string;
  price: number;
  deadlineDays: number;
  type: number;
}

const readErrorMessage = async (response: Response) => {
  try {
    const body = await response.json();
    return body?.message ?? body?.title ?? "Nao foi possivel concluir a operacao.";
  } catch {
    return "Nao foi possivel concluir a operacao.";
  }
};

const apiGet = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
};

const unwrapCollection = <T>(payload: T[] | { $values?: T[] } | null): T[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload?.$values ?? [];
};

export const getClients = async (): Promise<ClientDto[]> => {
  const payload = await apiGet<ClientDto[] | { $values?: ClientDto[] }>("/api/clients");
  return unwrapCollection(payload);
};

export const getEquipments = async (): Promise<EquipmentDto[]> => {
  const payload = await apiGet<EquipmentDto[] | { $values?: EquipmentDto[] }>(
    "/api/equipment",
  );
  return unwrapCollection(payload);
};

export const getUsers = async (): Promise<UserDto[]> => {
  const response = await authFetch("/api/users");

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as UserDto[] | { $values?: UserDto[] };
  return unwrapCollection(payload);
};

export const createEquipment = async (
  payload: CreateEquipmentPayload,
): Promise<EquipmentDto> => {
  const response = await authFetch("/api/equipment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
};

export const createService = async (
  payload: CreateServicePayload,
): Promise<ServiceDto> => {
  const response = await authFetch("/api/services", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
};
