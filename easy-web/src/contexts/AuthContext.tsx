import { createContext, useContext, useEffect, useMemo, useState } from "react";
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

  useEffect(() => {
    const handler = () => setSession(null);
    window.addEventListener("easy:session-expired", handler);
    return () => window.removeEventListener("easy:session-expired", handler);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      signIn: async (credentials) => {
        const nextSession = await login(credentials);
        saveSession(nextSession, credentials.rememberMe ?? true);
        setSession(nextSession);
        return nextSession;
      },
      signOut: () => {
        clearSession();
        setSession(null);
      },
    }),
    [session],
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
