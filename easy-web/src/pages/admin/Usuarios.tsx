import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { ChevronLeft, ChevronRight, Search, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getUserById, UserDto } from "@/lib/catalog";

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const getRoleClass = (role: string) => {
  if (role === "Admin") {
    return "bg-foreground text-background";
  }

  if (role === "Comercial") {
    return "bg-emerald-100 text-emerald-700";
  }

  return "bg-blue-100 text-blue-700";
};

const Usuarios = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [search, setSearch] = useState("");
  const [lookupId, setLookupId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    if (!session?.user.id) {
      setIsLoading(false);
      return;
    }

    getUserById(session.user.id)
      .then((user) => {
        if (isMounted) {
          setUsers([user]);
        }
      })
      .catch(() => {
        if (isMounted && session.user) {
          setUsers([session.user as UserDto]);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session?.user]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return users;
    }

    return users.filter((user) =>
      [user.name, user.email, user.role, user.cpf]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [search, users]);

  const handleLookup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!lookupId.trim()) {
      return;
    }

    setIsLookingUp(true);

    try {
      const user = await getUserById(lookupId.trim());
      setUsers((current) => {
        const withoutDuplicate = current.filter((item) => item.id !== user.id);
        return [user, ...withoutDuplicate];
      });
      setLookupId("");
      setMessage("Usuario carregado com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel consultar o usuario.",
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  return (
    <AdminLayout title="Gestao de Usuarios">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Usuarios do Sistema
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta por ID usando a rota disponivel no backend.
          </p>
        </div>
        <button
          onClick={() => navigate("/admin/usuarios/novo")}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <UserPlus className="h-4 w-4" />
          Adicionar Usuario
        </button>
      </div>

      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        O backend atual expoe apenas <span className="font-mono">GET /api/users/:id</span>.
        Para uma listagem completa nesta tela, falta um endpoint como{" "}
        <span className="font-mono">GET /api/users</span>.
      </div>

      <form
        onSubmit={handleLookup}
        className="mb-4 grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[1fr_auto]"
      >
        <input
          type="text"
          value={lookupId}
          onChange={(event) => setLookupId(event.target.value)}
          placeholder="GUID do usuario"
          className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
        />
        <button
          type="submit"
          disabled={!lookupId.trim() || isLookingUp}
          className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLookingUp ? "Consultando..." : "Consultar usuario"}
        </button>
      </form>

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Filtrar usuarios carregados..."
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {message && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {errorMessage && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">CPF</th>
                <th className="px-6 py-4">Perfil</th>
                <th className="px-6 py-4">ID</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Carregando usuario...
                  </td>
                </tr>
              )}

              {!isLoading && filteredUsers.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Nenhum usuario carregado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                          {getInitials(user.name) || "US"}
                        </div>
                        <span className="font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{user.email}</td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                      {user.cpf ?? "-"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getRoleClass(user.role)}`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                      {user.id}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredUsers.length} usuarios carregados
          </p>
          <div className="flex items-center gap-1">
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-sm font-medium text-background">
              1
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Usuarios;
