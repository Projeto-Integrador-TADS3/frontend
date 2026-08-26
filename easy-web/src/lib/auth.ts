export type AuthRole = "Admin" | "Engenheiro" | "Comercial" | string;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  cpf?: string;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  user: AuthUser;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  cpf: string;
  role: AuthRole;
  password: string;
  confirmPassword: string;
}

const AUTH_STORAGE_KEY = "easy.auth.session";
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export const safeFetch = async (input: string, init?: RequestInit): Promise<Response> => {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error("Erro de conexão. Verifique sua internet e tente novamente.");
  }
};

const getStorage = (rememberMe = true) =>
  rememberMe ? window.localStorage : window.sessionStorage;

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord =>
  value && typeof value === "object" ? (value as UnknownRecord) : {};

const getStringValue = (value: unknown, fallback = "") => {
  if (typeof value === "string") {
    return value;
  }

  if (value === undefined || value === null) {
    return fallback;
  }

  return String(value);
};

const normalizeUser = (payload: unknown): AuthUser => {
  const payloadRecord = asRecord(payload);
  const user = asRecord(payloadRecord.user ?? payload);

  return {
    id: getStringValue(user.id ?? user.userId),
    name: getStringValue(user.name ?? user.nome, "Usuário"),
    email: getStringValue(user.email),
    role: getStringValue(user.role ?? user.perfil, "Engenheiro"),
    cpf: user.cpf ? getStringValue(user.cpf) : undefined,
  };
};

const normalizeSession = (payload: unknown): AuthSession => {
  const payloadRecord = asRecord(payload);

  return {
    token: getStringValue(payloadRecord.token ?? payloadRecord.accessToken ?? payloadRecord.jwt),
    refreshToken: payloadRecord.refreshToken
      ? getStringValue(payloadRecord.refreshToken)
      : undefined,
    user: normalizeUser(payloadRecord.user ?? payload),
  };
};

const readErrorMessage = async (response: Response) => {
  try {
    const body = await response.json();
    return body?.message ?? body?.title ?? "Não foi possível concluir a operação.";
  } catch {
    return "Não foi possível concluir a operação.";
  }
};

export const saveSession = (session: AuthSession, rememberMe = true) => {
  const targetStorage = getStorage(rememberMe);
  const otherStorage = rememberMe ? window.sessionStorage : window.localStorage;

  targetStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  otherStorage.removeItem(AUTH_STORAGE_KEY);
};

export const getStoredSession = (): AuthSession | null => {
  const raw =
    window.localStorage.getItem(AUTH_STORAGE_KEY) ??
    window.sessionStorage.getItem(AUTH_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
};

export const clearSession = () => {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
};

const wasRemembered = () => Boolean(window.localStorage.getItem(AUTH_STORAGE_KEY));

export const refreshSession = async (): Promise<AuthSession | null> => {
  const session = getStoredSession();

  if (!session?.refreshToken) {
    return null;
  }

  const response = await safeFetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  });

  if (!response.ok) {
    clearSession();
    window.dispatchEvent(new CustomEvent("easy:session-expired"));
    return null;
  }

  const nextSession = normalizeSession(await response.json());
  saveSession(nextSession, wasRemembered());
  return nextSession;
};

export const authFetch = async (
  input: string,
  init: RequestInit = {},
): Promise<Response> => {
  const session = getStoredSession();
  const headers = new Headers(init.headers);

  if (session?.token) {
    headers.set("Authorization", `Bearer ${session.token}`);
  }

  const url = input.startsWith("http") ? input : `${API_BASE_URL}${input}`;
  const response = await safeFetch(url, { ...init, headers });

  if (response.status !== 401) {
    return response;
  }

  const refreshedSession = await refreshSession();

  if (!refreshedSession?.token) {
    return response;
  }

  headers.set("Authorization", `Bearer ${refreshedSession.token}`);
  return safeFetch(url, { ...init, headers });
};

export const login = async ({
  email,
  password,
  rememberMe = true,
}: LoginCredentials): Promise<AuthSession> => {
  const identifier = email.trim();
  const isEmailLogin = identifier.includes("@");

  const response = await safeFetch(
    `${API_BASE_URL}${isEmailLogin ? "/api/auth/login" : "/api/auth/login/cpf"}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        isEmailLogin ? { email: identifier, password } : { cpf: identifier, password },
      ),
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const session = normalizeSession(await response.json());
  saveSession(session, rememberMe);
  return session;
};

export const registerUser = async (payload: RegisterPayload): Promise<AuthUser> => {
  const response = await authFetch("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return normalizeUser(await response.json());
};
