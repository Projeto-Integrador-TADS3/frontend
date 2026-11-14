import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AuthSession,
  clearSession,
  getStoredSession,
  login,
  LoginCredentials,
  saveSession,
} from "@/lib/auth";

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  signIn: (credentials: LoginCredentials) => Promise<AuthSession>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());
  const queryClient = useQueryClient();

  useEffect(() => {
    // Sessão expirada: além de sair, descarta o cache (pode conter valores de outro papel).
    const handler = () => {
      queryClient.clear();
      setSession(null);
    };
    window.addEventListener("easy:session-expired", handler);
    return () => window.removeEventListener("easy:session-expired", handler);
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      signIn: async (credentials) => {
        const nextSession = await login(credentials);
        queryClient.clear(); // nada do usuário anterior sobrevive à troca de conta
        saveSession(nextSession, credentials.rememberMe ?? true);
        setSession(nextSession);
        return nextSession;
      },
      signOut: () => {
        clearSession();
        queryClient.clear(); // descarta dados (inclusive preços) em memória
        setSession(null);
      },
    }),
    [session, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
