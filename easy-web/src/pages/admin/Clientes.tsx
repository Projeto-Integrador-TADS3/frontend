import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { ChevronLeft, ChevronRight, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  ClientDto,
  createClient,
  deleteClient,
  getClients,
  updateClient,
} from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

type ClientForm = {
  name: string;
  cnpj: string;
  address: string;
  contacts: Array<{ id?: string; name: string; email: string; phone: string; role: string }>;
};

const emptyForm: ClientForm = {
  name: "",
  cnpj: "",
  address: "",
  contacts: [{ name: "", email: "", phone: "", role: "Principal" }],
};

const Clientes = () => {
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const loadClients = () => {
    setIsLoading(true);
    setErrorMessage("");

    getClients()
      .then(setClients)
      .catch((error) => {
        setErrorMessage(
          error instanceof Error ? error.message : "Não foi possível carregar clientes.",
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadClients();
  }, []);

  const filteredClients = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return clients;
    }

    return clients.filter((client) =>
      [client.name, client.cnpj, client.email, client.phone, client.address, ...(client.contacts ?? []).flatMap((contact) => [contact.name, contact.email, contact.phone, contact.role])]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [clients, search]);

  const canSubmit =
    form.name.trim() &&
    form.cnpj.trim() &&
    form.address.trim() &&
    form.contacts.length > 0 &&
    form.contacts.every((contact) => contact.name.trim() && contact.email.trim() && contact.phone.trim()) &&
    !isSubmitting;

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingClientId(null);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const openEditForm = (client: ClientDto) => {
    setForm({
      name: client.name,
      cnpj: client.cnpj,
      address: client.address,
      contacts: (client.contacts ?? []).map((contact) => ({
        id: contact.id,
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        role: contact.role,
      })),
    });
    setEditingClientId(client.id);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const closeForm = () => {
    setForm(emptyForm);
    setEditingClientId(null);
    setIsFormOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha todos os campos do cliente.");
      return;
    }

    setIsSubmitting(true);

    try {
      const contacts = form.contacts.map(({ id, ...contact }) => ({
        ...(id ? { id } : {}),
        name: contact.name.trim(),
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        role: contact.role.trim(),
      }));
      const payload = {
        name: form.name.trim(),
        cnpj: form.cnpj.trim(),
        address: form.address.trim(),
        email: contacts[0]?.email ?? "",
        phone: contacts[0]?.phone ?? "",
        contacts,
      };

      if (editingClientId) {
        const updated = await updateClient(editingClientId, payload);
        setClients((current) =>
          current.map((client) => (client.id === updated.id ? updated : client)),
        );
        setMessage("Cliente atualizado com sucesso.");
      } else {
        const created = await createClient(payload);
        setClients((current) => [created, ...current]);
        setMessage("Cliente cadastrado com sucesso.");
      }

      closeForm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar o cliente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (client: ClientDto) => {
    const confirmed = window.confirm(`Excluir o cliente ${client.name}?`);

    if (!confirmed) {
      return;
    }

    setMessage("");
    setErrorMessage("");

    try {
      await deleteClient(client.id);
      setClients((current) => current.filter((item) => item.id !== client.id));
      setMessage("Cliente excluído com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir o cliente.",
      );
    }
  };

  return (
    <AdminLayout title="Clientes">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Clientes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte e mantenha os clientes cadastrados no backend.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Adicionar Cliente
        </button>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="sm:max-w-[600px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <DialogTitle>{editingClientId ? "Editar cliente" : "Novo cliente"}</DialogTitle>
            </DialogHeader>

            <div className="grid gap-4 md:grid-cols-2">
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Razão social"
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
              <input
                value={form.cnpj}
                onChange={(event) => setForm((current) => ({ ...current, cnpj: event.target.value }))}
                placeholder="CNPJ"
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
              <input
                value={form.address}
                onChange={(event) =>
                  setForm((current) => ({ ...current, address: event.target.value }))
                }
                placeholder="Endereço"
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground md:col-span-2"
              />
            </div>

            <div className="mt-5 rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Contatos da empresa</p>
                  <p className="text-xs text-muted-foreground">Cadastre quantos contatos forem necessários.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm((current) => ({
                    ...current,
                    contacts: [...current.contacts, { name: "", email: "", phone: "", role: "" }],
                  }))}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  <Plus className="h-3.5 w-3.5" /> Contato
                </button>
              </div>
              <div className="space-y-3">
                {form.contacts.map((contact, index) => (
                  <div key={contact.id ?? index} className="rounded-md bg-accent/30 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold">Contato {index + 1}</p>
                      {form.contacts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setForm((current) => ({
                            ...current,
                            contacts: current.contacts.filter((_, contactIndex) => contactIndex !== index),
                          }))}
                          className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Remover contato"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      <input
                        value={contact.name}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          contacts: current.contacts.map((item, contactIndex) => contactIndex === index ? { ...item, name: event.target.value } : item),
                        }))}
                        placeholder="Nome"
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                      />
                      <input
                        value={contact.role}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          contacts: current.contacts.map((item, contactIndex) => contactIndex === index ? { ...item, role: event.target.value } : item),
                        }))}
                        placeholder="Cargo"
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                      />
                      <input
                        type="email"
                        value={contact.email}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          contacts: current.contacts.map((item, contactIndex) => contactIndex === index ? { ...item, email: event.target.value } : item),
                        }))}
                        placeholder="E-mail"
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                      />
                      <input
                        value={contact.phone}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          contacts: current.contacts.map((item, contactIndex) => contactIndex === index ? { ...item, phone: event.target.value } : item),
                        }))}
                        placeholder="Telefone"
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="mt-6">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? "Salvando..." : "Salvar"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
                <th className="px-6 py-4">CNPJ</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Telefone</th>
                <th className="px-6 py-4">Contatos</th>
                <th className="px-6 py-4">Endereço</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={7}>
                    Carregando clientes...
                  </td>
                </tr>
              )}

              {!isLoading && filteredClients.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={7}>
                    Nenhum cliente encontrado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredClients.map((client) => (
                  <tr
                    key={client.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4 font-medium">{client.name}</td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                      {client.cnpj}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{client.email}</td>
                    <td className="px-6 py-4 text-muted-foreground">{client.phone}</td>
                    <td className="px-6 py-4 text-muted-foreground">{client.contacts?.length ?? 0}</td>
                    <td className="px-6 py-4 text-muted-foreground">{client.address}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(client)}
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
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredClients.length} de {clients.length} clientes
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

export default Clientes;
