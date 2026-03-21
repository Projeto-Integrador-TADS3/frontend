import { useState } from "react";
import loginBanner from "@/assets/login-banner.jpg";

// TODO: Alterar imagem, integrar com backend e alterar o svg do lado do título

const Index = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const emailActive = emailFocused || email.length > 0;
  const passwordActive = passwordFocused || password.length > 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F7] px-6">
      <div className="w-full max-w-md bg-[#FFFFFF] px-10 py-5 rounded-lg shadow-2xl">
        {/* Logo */}
        <div className="mb-8 flex items-center justify-center gap-2">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14 0L28 14L14 28L0 14L14 0Z" className="fill-foreground" />
          </svg>
          <span className="font-heading text-xl text-[#94A3B8] font-semibold tracking-tight">EASY</span>
        </div>

        {/* Banner */}
        <div className="mb-8 overflow-hidden rounded-lg">
          <img
            src={loginBanner}
            alt="Interior elegante com luminária moderna"
            className="h-44 w-full object-cover"
          />
        </div>

        {/* Heading */}
        <div className="mb-8 text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Bem-vindo de volta
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Entre na sua conta EASY
          </p>
        </div>

        {/* Form */}
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          {/* Email Field */}
          <div>
            <label className="text-[#334155] font-bold text-sm block mb-1.5">E-mail</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="3" width="14" height="10" rx="2" stroke="#94A3B8" strokeWidth="1.3"/>
                  <path d="M1 6L8 9.5L15 6" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemplo@email.com"
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                className={`w-full rounded-lg border pl-9 pr-4 py-3 text-sm bg-transparent transition-colors outline-none ${
                  emailFocused ? "border-foreground" : "border-[#E2E8F0]"
                }`}
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[#334155] font-bold text-sm">Senha</label>
              <button
                type="button"
                className="text-xs font-medium text-[#1B2B3C] transition-colors hover:text-foreground"
              >
                Esqueci minha senha
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <rect x="3" y="7" width="10" height="7.5" rx="1.5" stroke="#94A3B8" strokeWidth="1.3"/>
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round"/>
                  <circle cx="8" cy="10.5" r="1" fill="#94A3B8"/>
                </svg>
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                className={`w-full rounded-lg border pl-9 pr-4 py-3 text-sm bg-transparent outline-none transition-colors ${
                  passwordFocused ? "border-foreground" : "border-[#E2E8F0]"
                }`}
              />
            </div>
          </div>

          {/* Remember Me */}
          <label className="flex cursor-pointer items-center gap-2.5">
            <div
              className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                rememberMe
                  ? "border-foreground bg-foreground"
                  : "border-muted-foreground"
              }`}
              onClick={() => setRememberMe(!rememberMe)}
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
            </div>
            <span className="text-sm text-muted-foreground">Lembrar de mim</span>
          </label>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!email || !password}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B2B3C] py-3.5 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            onClick={() => window.location.href = '/admin'}
          >
            Entrar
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

        {/* Create Account */}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Não possui uma conta?{" "}
          <button 
            className="font-heading font-semibold text-foreground hover:underline"
            onClick={() => window.location.href = '/criar-conta'}
          >
            Criar conta
          </button>
        </p>
      </div>
    </div>
  );
};

export default Index;
