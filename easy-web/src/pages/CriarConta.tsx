import { useState } from "react";
import { ArrowLeft, IdCard, Mail, Lock, ShieldCheck, User, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { AuthRole, registerUser } from "@/lib/auth";

const roleOptions: AuthRole[] = ["Admin", "Comercial", "Engenheiro"];

const CreateAccount = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [role, setRole] = useState<AuthRole>("Engenheiro");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const passwordsMatch = password === confirmPassword;
  const isValid =
    name.trim() &&
    email.trim() &&
    cpf.replace(/\D/g, "").length === 11 &&
    role &&
    password.length >= 8 &&
    confirmPassword &&
    passwordsMatch;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!isValid) {
      setErrorMessage("Preencha os dados corretamente antes de cadastrar.");
      return;
    }

    setIsSubmitting(true);

    try {
      await registerUser({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.replace(/\D/g, ""),
        role,
        password,
        confirmPassword,
      });

      setMessage("Usuário cadastrado com sucesso.");
      setName("");
      setEmail("");
      setCpf("");
      setRole("Engenheiro");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível cadastrar o usuário.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Cadastro de Usuário">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate("/admin/usuarios")}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para usuários
        </button>

        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <div className="mb-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-foreground text-background">
              <UserPlus className="h-5 w-5" />
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight">
              Cadastrar usuário
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Crie uma conta interna para acesso ao sistema EASY.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                Nome completo
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nome do usuário"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="usuário@easy.com"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                CPF
              </label>
              <div className="relative">
                <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={cpf}
                  onChange={(event) => setCpf(event.target.value)}
                  placeholder="Somente números"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                Perfil
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as AuthRole)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground"
                >
                  {roleOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full rounded-lg border border-[#E2E8F0] bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-[#334155]">
                  Confirmar senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repita a senha"
                    className={`w-full rounded-lg border bg-transparent py-3 pl-9 pr-4 text-sm outline-none transition-colors focus:border-foreground ${
                      confirmPassword && !passwordsMatch
                        ? "border-red-400"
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
            </div>

            {message && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {message}
              </p>
            )}

            {errorMessage && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {errorMessage}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/admin/usuarios")}
                className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!isValid || isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B2B3C] px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UserPlus className="h-4 w-4" />
                {isSubmitting ? "Cadastrando..." : "Cadastrar usuário"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CreateAccount;
