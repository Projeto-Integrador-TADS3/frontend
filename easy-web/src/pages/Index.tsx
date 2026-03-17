import { useState } from "react";
import loginBanner from "@/assets/login-banner.jpg";

const Index = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const emailActive = emailFocused || email.length > 0;
  const passwordActive = passwordFocused || password.length > 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 flex items-center justify-center gap-2">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14 0L28 14L14 28L0 14L14 0Z" className="fill-foreground" />
          </svg>
          <span className="font-heading text-xl font-semibold tracking-tight">EASY</span>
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
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Bem-vindo de volta
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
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
          <div className="relative">
            <label
              className={`pointer-events-none absolute left-4 transition-all duration-200 ease-out ${
                emailActive
                  ? "top-2 text-[11px] font-medium text-muted-foreground"
                  : "top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
              }`}
            >
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              className={`w-full rounded-lg border bg-background px-4 pb-3 pt-6 text-sm outline-none transition-colors ${
                emailFocused ? "border-foreground" : "border-input"
              }`}
            />
          </div>

          {/* Password Field */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="sr-only">Senha</span>
              <span />
              <button
                type="button"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Esqueci minha senha
              </button>
            </div>
            <div className="relative">
              <label
                className={`pointer-events-none absolute left-4 transition-all duration-200 ease-out ${
                  passwordActive
                    ? "top-2 text-[11px] font-medium text-muted-foreground"
                    : "top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
                }`}
              >
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                className={`w-full rounded-lg border bg-background px-4 pb-3 pt-6 text-sm outline-none transition-colors ${
                  passwordFocused ? "border-foreground" : "border-input"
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3.5 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90"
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
          <button className="font-heading font-semibold text-foreground hover:underline">
            Criar conta
          </button>
        </p>
      </div>
    </div>
  );
};

export default Index;
