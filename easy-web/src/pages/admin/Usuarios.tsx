import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  Save,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { deleteUser, getUsers, updateUser, UserDto } from "@/lib/catalog";

const roleOptions = ["Admin", "Comercial", "Engenheiro"];

interface EditUserForm {
  name: string;
  email: string;
  cpf: string;
  role: string;
}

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
  const [editingUserId, setEditingUserId] = useState("");
  const [editForm, setEditForm] = useState<EditUserForm>({
    name: "",
    email: "",
    cpf: "",
    role: "Engenheiro",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    getUsers()
      .then((items) => {
        if (isMounted) {
          setUsers(items);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Nao foi possivel carregar usuarios.",
          );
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
  }, []);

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

  const startEdit = (user: UserDto) => {
    setMessage("");
    setErrorMessage("");
    setEditingUserId(user.id);
    setEditForm({
      name: user.name,
      email: user.email,
      cpf: user.cpf ?? "",
      role: user.role,
    });
  };

  const cancelEdit = () => {
    setEditingUserId("");
    setEditForm({ name: "", email: "", cpf: "", role: "Engenheiro" });
  };

  const saveUser = async (id: string) => {
    setMessage("");
    setErrorMessage("");

    const cpf = editForm.cpf.replace(/\D/g, "");

    if (!editForm.name.trim() || !editForm.email.trim() || cpf.length !== 11 || !editForm.role) {
      setErrorMessage("Preencha nome, email, CPF com 11 digitos e perfil.");
      return;
    }

    setIsSaving(true);

    try {
      const updated = await updateUser(id, {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        cpf,
        role: editForm.role,
      });

      setUsers((current) => current.map((user) => (user.id === id ? updated : user)));
      setMessage(
        session?.user.id === id
          ? "Usuario atualizado. Entre novamente para renovar suas permissoes."
          : "Usuario atualizado com sucesso.",
      );
      cancelEdit();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel atualizar o usuario.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const removeUser = async (user: UserDto) => {
    setMessage("");
    setErrorMessage("");

    if (!window.confirm(`Excluir o usuario ${user.name}?`)) {
      return;
    }

    setDeletingUserId(user.id);

    try {
      await deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setMessage("Usuario excluido com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel excluir o usuario.",
      );
    } finally {
      setDeletingUserId("");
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
            Consulte, edite e remova contas cadastradas no backend.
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
                <th className="px-6 py-4 text-right">Acoes</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={6}>
                    Carregando usuarios...
                  </td>
                </tr>
              )}

              {!isLoading && filteredUsers.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={6}>
                    Nenhum usuario encontrado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredUsers.map((user) => {
                  const isEditing = editingUserId === user.id;
                  const isCurrentUser = session?.user.id === user.id;

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                    >
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input
                            value={editForm.name}
                            onChange={(event) =>
                              setEditForm((current) => ({
                                ...current,
                                name: event.target.value,
                              }))
                            }
                            className="w-56 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                          />
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                              {getInitials(user.name) || "US"}
                            </div>
                            <span className="font-medium">{user.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {isEditing ? (
                          <input
                            type="email"
                            value={editForm.email}
                            onChange={(event) =>
                              setEditForm((current) => ({
                                ...current,
                                email: event.target.value,
                              }))
                            }
                            className="w-56 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                          />
                        ) : (
                          user.email
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                        {isEditing ? (
                          <input
                            value={editForm.cpf}
                            onChange={(event) =>
                              setEditForm((current) => ({
                                ...current,
                                cpf: event.target.value,
                              }))
                            }
                            className="w-36 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                          />
                        ) : (
                          user.cpf ?? "-"
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <select
                            value={editForm.role}
                            onChange={(event) =>
                              setEditForm((current) => ({
                                ...current,
                                role: event.target.value,
                              }))
                            }
                            className="w-36 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                          >
                            {roleOptions.map((role) => (
                              <option key={role} value={role}>
                                {role}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getRoleClass(user.role)}`}
                          >
                            {user.role}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                        {user.id}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveUser(user.id)}
                                disabled={isSaving}
                                title="Salvar usuario"
                                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                title="Cancelar edicao"
                                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(user)}
                                title="Editar usuario"
                                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-accent"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeUser(user)}
                                disabled={deletingUserId === user.id || isCurrentUser}
                                title={
                                  isCurrentUser
                                    ? "Nao e possivel excluir o usuario autenticado"
                                    : "Excluir usuario"
                                }
                                className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredUsers.length} de {users.length} usuarios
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
