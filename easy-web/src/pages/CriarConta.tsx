import { useState } from "react";
import loginBanner from "@/assets/login-banner.jpg";

const CreateAccount = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);

  const passwordsMatch = password === confirmPassword;
  const isValid =
    name && email && password && confirmPassword && passwordsMatch;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F7] px-6">
      <div className="w-full max-w-md bg-[#FFFFFF] px-10 py-5 rounded-lg shadow-2xl">
        {/* Logo */}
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
          <span className="font-heading text-xl text-[#94A3B8] font-semibold tracking-tight">
            EASY
          </span>
        </div>

        {/* Heading */}
        <div className="mb-8 text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Criar conta
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Preencha os dados para se cadastrar
          </p>
        </div>

        {/* Form */}
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          {/* Name Field */}
          <div>
            <label className="text-[#334155] font-bold text-sm block mb-1.5">
              Nome completo
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <circle
                    cx="8"
                    cy="5"
                    r="3"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M2 14c0-3 2-5 6-5s6 2 6 5"
                    stroke="#94A3B8"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome completo"
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                className={`w-full rounded-lg border pl-9 pr-4 py-3 text-sm bg-transparent transition-colors outline-none ${
                  nameFocused ? "border-foreground" : "border-[#E2E8F0]"
                }`}
              />
            </div>
          </div>

          {/* Email Field */}
          <div>
            <label className="text-[#334155] font-bold text-sm block mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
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
            <label className="text-[#334155] font-bold text-sm block mb-1.5">
              Senha
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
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

          {/* Confirm Password Field */}
          <div>
            <label className="text-[#334155] font-bold text-sm block mb-1.5">
              Confirmar senha
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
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
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                onFocus={() => setConfirmPasswordFocused(true)}
                onBlur={() => setConfirmPasswordFocused(false)}
                className={`w-full rounded-lg border pl-9 pr-4 py-3 text-sm bg-transparent outline-none transition-colors ${
                  confirmPassword && !passwordsMatch
                    ? "border-red-400"
                    : confirmPasswordFocused
                      ? "border-foreground"
                      : "border-[#E2E8F0]"
                }`}
              />
            </div>
            {confirmPassword && !passwordsMatch && (
              <p className="mt-1.5 text-xs text-red-500">
                As senhas não coincidem
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isValid}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B2B3C] py-3.5 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Criar conta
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

        {/* Login Link */}
        <p className="mt-6 mb-4 text-center text-sm text-muted-foreground">
          Já possui uma conta?{" "}
          <button
            className="font-heading font-semibold text-foreground hover:underline"
            onClick={() => (window.location.href = "/")}
          >
            Entrar
          </button>
        </p>
      </div>
    </div>
  );
};

export default CreateAccount;
