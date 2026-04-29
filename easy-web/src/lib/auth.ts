export type AuthRole = "Admin" | "Engenheiro" | "Comercial" | string;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  user: AuthUser;
  isMockAdmin?: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export const MOCK_ADMIN = {
  email: "admin@easy.com",
  password: "Admin@123",
};

const AUTH_STORAGE_KEY = "easy.auth.session";
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

const getStorage = (rememberMe = true) =>
  rememberMe ? window.localStorage : window.sessionStorage;

const normalizeUser = (payload: any): AuthUser => {
  const user = payload?.user ?? payload;

  return {
    id: String(user?.id ?? user?.userId ?? "mock-admin"),
    name: user?.name ?? user?.nome ?? "Admin EASY",
    email: user?.email ?? MOCK_ADMIN.email,
    role: user?.role ?? user?.perfil ?? "Engenheiro",
  };
};

const normalizeSession = (payload: any): AuthSession => ({
  token: payload?.token ?? payload?.accessToken ?? payload?.jwt ?? "",
  refreshToken: payload?.refreshToken,
  user: normalizeUser(payload?.user ?? payload),
});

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

  if (!session?.refreshToken || session.isMockAdmin) {
    return null;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  });

  if (!response.ok) {
    clearSession();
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
  const response = await fetch(url, { ...init, headers });

  if (response.status !== 401) {
    return response;
  }

  const refreshedSession = await refreshSession();

  if (!refreshedSession?.token) {
    return response;
  }

  headers.set("Authorization", `Bearer ${refreshedSession.token}`);
  return fetch(url, { ...init, headers });
};

export const login = async ({
  email,
  password,
  rememberMe = true,
}: LoginCredentials): Promise<AuthSession> => {
  if (
    email.trim().toLowerCase() === MOCK_ADMIN.email &&
    password === MOCK_ADMIN.password
  ) {
    return {
      token: "mock-admin-token",
      refreshToken: "mock-admin-refresh-token",
      isMockAdmin: true,
      user: {
        id: "mock-admin",
        name: "Admin EASY",
        email: MOCK_ADMIN.email,
        role: "Admin",
      },
    };
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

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
