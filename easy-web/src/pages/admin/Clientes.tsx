import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import ClientFormDialog from "@/components/client/ClientFormDialog";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import {
  ClientDto,
  deleteClient,
  getClients,
  VERSIONED_ENTITIES,
} from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";
import { canManagePricing } from "@/lib/roles";

const Clientes = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  // Cadastro de clientes é do comercial; o engenheiro consulta.
  const canEdit = canManagePricing(session?.user.role);
  const [search, setSearch] = useState("");
  const [editingClient, setEditingClient] = useState<ClientDto | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const clientsQuery = useQuery({
    queryKey: queryKeys.clients,
    queryFn: getClients,
  });
  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data]);

  const filteredClients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clients;

    return clients.filter((client) =>
      [
        client.name,
        client.tradeName,
        client.cnpj,
        client.email,
        client.phone,
        client.city,
        client.state,
        client.segment,
        client.fullAddress,
        ...client.contacts.map((contact) => contact.name),
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [clients, search]);

  const openForm = (client: ClientDto | null) => {
    setEditingClient(client);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const handleSaved = (saved: ClientDto, mode: "created" | "updated") => {
    queryClient.setQueryData<ClientDto[]>(queryKeys.clients, (current = []) =>
      mode === "created"
        ? [saved, ...current]
        : current.map((client) => (client.id === saved.id ? saved : client)),
    );
    queryClient.invalidateQueries({
      queryKey: queryKeys.clientOverview(saved.id),
    });
    setMessage(
      mode === "created"
        ? "Cliente cadastrado com sucesso."
        : "Cliente atualizado com sucesso.",
    );
  };

  const handleDelete = async (client: ClientDto) => {
    if (!window.confirm(`Excluir o cliente ${client.name}?`)) return;

    setMessage("");
    setErrorMessage("");
    try {
      await deleteClient(client.id);
      queryClient.setQueryData<ClientDto[]>(queryKeys.clients, (current = []) =>
        current.filter((item) => item.id !== client.id),
      );
      setMessage("Cliente excluído com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o cliente.",
      );
    }
  };

  const loadError =
    clientsQuery.error instanceof Error ? clientsQuery.error.message : "";

  return (
    <AdminLayout title="Clientes">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Clique em um cliente para ver cadastro completo, contatos e
            propostas.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar Cliente
          </button>
        )}
      </div>

      <ClientFormDialog
        open={isFormOpen}
        client={editingClient}
        onOpenChange={setIsFormOpen}
        onSaved={handleSaved}
      />

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar cliente..."
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {message && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {(errorMessage || loadError) && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage || loadError}
        </p>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">CNPJ</th>
                <th className="px-6 py-4">Contato principal</th>
                <th className="px-6 py-4">Telefone</th>
                <th className="px-6 py-4">Cidade/UF</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clientsQuery.isLoading && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-muted-foreground"
                    colSpan={6}
                  >
                    Carregando clientes...
                  </td>
                </tr>
              )}

              {!clientsQuery.isLoading && filteredClients.length === 0 && (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-muted-foreground"
                    colSpan={6}
                  >
                    Nenhum cliente encontrado.
                  </td>
                </tr>
              )}

              {filteredClients.map((client) => {
                const mainContact = client.contacts[0];
                return (
                  <tr
                    key={client.id}
                    onClick={() => navigate(`/admin/clientes/${client.id}`)}
                    className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4">
                      <p className="font-medium">
                        {client.tradeName || client.name}
                        {client.version ? (
                          <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            v{client.version}
                          </span>
                        ) : null}
                      </p>
                      {client.tradeName && (
                        <p className="text-xs text-muted-foreground">
                          {client.name}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                      {client.cnpj}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {mainContact ? (
                        <>
                          <p>{mainContact.name}</p>
                          <p className="text-xs">{mainContact.email}</p>
                        </>
                      ) : (
                        client.email || "-"
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {client.phone || "-"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {[client.city, client.state].filter(Boolean).join("/") ||
                        "-"}
                    </td>
                    <td
                      className="px-6 py-4"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/admin/clientes/${client.id}`)
                          }
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          aria-label="Ver cliente"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <VersionHistoryDialog
                          entityName={VERSIONED_ENTITIES.Client}
                          entityId={client.id}
                          title={client.name}
                          iconOnly
                        />
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => openForm(client)}
                              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                              aria-label="Editar cliente"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(client)}
                              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                              aria-label="Excluir cliente"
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

        <div className="border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredClients.length} de {clients.length} clientes
          </p>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Clientes;
