import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import loginBanner from "@/assets/login-banner.jpg";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const from = (location.state as { from?: { pathname?: string } } | null)?.from
    ?.pathname;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await signIn({ email, password, rememberMe });
      navigate(from ?? "/admin", { replace: true });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "E-mail ou senha inválidos.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F7] px-6">
      <div className="w-full max-w-md rounded-lg bg-[#FFFFFF] px-10 py-5 shadow-2xl">
        <div className="mb-8 flex items-center justify-center gap-2">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M14 0L28 14L14 28L0 14L14 0Z"
              className="fill-foreground"
            />
          </svg>
          <span className="font-heading text-xl font-semibold tracking-tight text-[#94A3B8]">
            EASY
          </span>
        </div>

        <div className="mb-8 overflow-hidden rounded-lg">
          <img
            src={loginBanner}
            alt="Interior elegante com luminaria moderna"
            className="h-44 w-full object-cover"
          />
        </div>

        <div className="mb-8 text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Bem-vindo de volta
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Entre na sua conta EASY
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#334155]">
              E-mail ou CPF
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect
                    x="1"
                    y="3"
                    width="14"
                    height="10"
                    rx="2"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M1 6L8 9.5L15 6"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <input
                type="text"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="exemplo@email.com ou 00000000000"
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                className={`w-full rounded-lg border bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors ${
                  emailFocused ? "border-foreground" : "border-[#E2E8F0]"
                }`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-[#334155]">
              Senha
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect
                    x="3"
                    y="7"
                    width="10"
                    height="7.5"
                    rx="1.5"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                  <circle cx="8" cy="10.5" r="1" fill="#94A3B8" />
                </svg>
              </span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="********"
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                className={`w-full rounded-lg border bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors ${
                  passwordFocused ? "border-foreground" : "border-[#E2E8F0]"
                }`}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5">
            <button
              type="button"
              aria-pressed={rememberMe}
              className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                rememberMe
                  ? "border-foreground bg-foreground"
                  : "border-muted-foreground"
              }`}
              onClick={() => setRememberMe((current) => !current)}
            >
              {rememberMe && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path
                    d="M1 4L3.5 6.5L9 1"
                    stroke="hsl(var(--primary-foreground))"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            <span className="text-sm text-muted-foreground">Lembrar de mim</span>
          </label>

          {errorMessage && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={!email || !password || isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B2B3C] py-3.5 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting ? "Entrando..." : "Entrar"}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M6 3L11 8L6 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11 8H1"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Index;
