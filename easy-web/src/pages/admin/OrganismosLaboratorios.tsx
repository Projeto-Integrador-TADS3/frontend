import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, Search, Trash2 } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import {
  CERTIFICATION_BODY_TYPE,
  CERTIFICATION_BODY_TYPE_LABELS,
  CertificationBodyDto,
  LaboratoryDto,
  VERSIONED_ENTITIES,
  createCertificationBody,
  createLaboratory,
  deleteCertificationBody,
  deleteLaboratory,
  getCertificationBodies,
  getLaboratories,
  updateCertificationBody,
  updateLaboratory,
} from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";
import { canManageCatalog, canManageCertificationBodies } from "@/lib/roles";

const inputClass =
  "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryButton =
  "rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent";
const iconButton =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";
const dangerIconButton =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive";

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const StatusBadge = ({ active }: { active: boolean }) => (
  <span
    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"
    }`}
  >
    {active ? "Ativo" : "Inativo"}
  </span>
);

const Feedback = ({ message, error }: { message: string; error: string }) => (
  <>
    {message && (
      <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        {message}
      </p>
    )}
    {error && (
      <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
    )}
  </>
);

const SearchBox = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) => (
  <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
    <Search className="h-4 w-4 text-muted-foreground" />
    <input
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
    />
  </div>
);

// ---------------------------------------------------------------- Estado comum das duas abas

interface CatalogCrudConfig<T extends { id: string; name: string }, F> {
  queryKey: readonly unknown[];
  /** Chave invalidada após salvar/excluir (a lista de ativos e a com inativos). */
  invalidateKey: readonly unknown[];
  fetchAll: () => Promise<T[]>;
  searchText: (item: T) => string[];
  emptyForm: F;
  toForm: (item: T) => F;
  save: (form: F, editingId: string | null) => Promise<unknown>;
  remove: (item: T) => Promise<void>;
  /** Ex.: { article: "o", noun: "organismo" } → "Organismo cadastrado.", "Excluir o organismo X?". */
  article: "o" | "a";
  noun: string;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Lista com busca + formulário em diálogo + exclusão, com mensagens de retorno. */
const useCatalogCrud = <T extends { id: string; name: string }, F>(config: CatalogCrudConfig<T, F>) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<F>(config.emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const done = config.article === "o" ? "" : "a";

  const query = useQuery({ queryKey: config.queryKey, queryFn: config.fetchAll });
  const items = useMemo(() => query.data ?? [], [query.data]);
  const { searchText } = config;
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => searchText(item).some((value) => value.toLowerCase().includes(term)));
  }, [items, search, searchText]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: config.invalidateKey });

  const closeForm = () => {
    setForm(config.emptyForm);
    setEditingId(null);
    setIsFormOpen(false);
  };

  const saveMutation = useMutation({
    mutationFn: () => config.save(form, editingId),
    onSuccess: () => {
      setMessage(`${capitalize(config.noun)} ${editingId ? `atualizad${done || "o"}` : `cadastrad${done || "o"}`}.`);
      closeForm();
      invalidate();
    },
    onError: (err) => setError(errorText(err, `Não foi possível salvar ${config.article} ${config.noun}.`)),
  });

  const deleteMutation = useMutation({
    mutationFn: config.remove,
    onSuccess: () => {
      setMessage(`${capitalize(config.noun)} excluíd${done || "o"}.`);
      invalidate();
    },
    onError: (err) => setError(errorText(err, `Não foi possível excluir ${config.article} ${config.noun}.`)),
  });

  const openForm = (item?: T) => {
    setForm(item ? config.toForm(item) : config.emptyForm);
    setEditingId(item?.id ?? null);
    setIsFormOpen(true);
    setMessage("");
    setError("");
  };

  const submit = () => {
    setError("");
    saveMutation.mutate();
  };

  const handleDelete = (item: T) => {
    if (!window.confirm(`Excluir ${config.article} ${config.noun} ${item.name}?`)) return;
    setMessage("");
    setError("");
    deleteMutation.mutate(item);
  };

  return {
    query,
    filtered,
    search,
    setSearch,
    form,
    setForm,
    editingId,
    isFormOpen,
    message,
    error,
    saveMutation,
    deleteMutation,
    openForm,
    closeForm,
    submit,
    handleDelete,
  };
};

// ---------------------------------------------------------------- Laboratórios

const emptyLab = { name: "", isActive: true };

const LaboratoriesSection = ({ canWrite }: { canWrite: boolean }) => {
  const {
    query: labsQuery,
    filtered,
    search,
    setSearch,
    form,
    setForm,
    editingId,
    isFormOpen,
    message,
    error,
    saveMutation,
    deleteMutation,
    openForm,
    closeForm,
    submit,
    handleDelete,
  } = useCatalogCrud<LaboratoryDto, typeof emptyLab>({
    queryKey: queryKeys.catalog.laboratoriesAll,
    invalidateKey: queryKeys.catalog.laboratories,
    fetchAll: () => getLaboratories(true),
    searchText: (lab) => [lab.name],
    emptyForm: emptyLab,
    toForm: (lab) => ({ name: lab.name, isActive: lab.isActive }),
    save: (data, id) => {
      const payload = { name: data.name.trim(), isActive: data.isActive };
      return id ? updateLaboratory(id, payload) : createLaboratory(payload);
    },
    remove: (lab) => deleteLaboratory(lab.id),
    article: "o",
    noun: "laboratório",
  });
  const labs = labsQuery.data ?? [];

  const columns = canWrite ? 3 : 2;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            O laboratório aparece na proposta. Com só um ativo, ele é escolhido automaticamente.
          </p>
          {!canWrite && (
            <p className="mt-1 text-xs text-muted-foreground">Somente Engenheiro e Admin alteram laboratórios. O Comercial apenas visualiza.</p>
          )}
        </div>
        {canWrite && (
          <button type="button" onClick={() => openForm()} className={primaryButton}>
            <Plus className="h-4 w-4" />
            Adicionar laboratório
          </button>
        )}
      </div>

      <div className="mb-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar laboratório..." />
      </div>

      <Feedback message={message} error={error || (labsQuery.error ? errorText(labsQuery.error, "") : "")} />

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Situação</th>
                {canWrite && <th className="px-6 py-4">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {labsQuery.isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={columns}>
                    Carregando laboratórios...
                  </td>
                </tr>
              )}
              {!labsQuery.isLoading && filtered.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={columns}>
                    Nenhum laboratório cadastrado.
                  </td>
                </tr>
              )}
              {filtered.map((lab) => (
                <tr key={lab.id} className="border-b border-border last:border-0 transition-colors hover:bg-accent/30">
                  <td className="px-6 py-4 font-medium">{lab.name}</td>
                  <td className="px-6 py-4">
                    <StatusBadge active={lab.isActive} />
                  </td>
                  {canWrite && (
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => openForm(lab)} className={iconButton} aria-label="Editar laboratório">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(lab)}
                          className={dangerIconButton}
                          aria-label="Excluir laboratório"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="sm:max-w-[425px]">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <DialogHeader className="mb-4">
              <DialogTitle>{editingId ? "Editar laboratório" : "Novo laboratório"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Nome</label>
                <input
                  value={form.name}
                  maxLength={120}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Ex.: Telecom"
                  className={inputClass}
                  autoFocus
                />
              </div>
              <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">Ativo</span>
                  <span className="block text-xs text-muted-foreground">Inativo não aparece em propostas novas.</span>
                </span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))}
                />
              </label>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
            <DialogFooter className="mt-6">
              <button type="button" onClick={closeForm} className={secondaryButton}>
                Cancelar
              </button>
              <button type="submit" disabled={!form.name.trim() || saveMutation.isPending} className={primaryButton}>
                <Save className="h-4 w-4" />
                {saveMutation.isPending ? "Salvando..." : "Salvar"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};

// ---------------------------------------------------- Organismos certificadores

const emptyBody = {
  name: "",
  type: CERTIFICATION_BODY_TYPE.OCD as number,
  email: "",
  phone: "",
  isActive: true,
};

const CertificationBodiesSection = ({ canWrite }: { canWrite: boolean }) => {
  const {
    query: bodiesQuery,
    filtered,
    search,
    setSearch,
    form,
    setForm,
    editingId,
    isFormOpen,
    message,
    error,
    saveMutation,
    deleteMutation,
    openForm,
    closeForm,
    submit,
    handleDelete,
  } = useCatalogCrud<CertificationBodyDto, typeof emptyBody>({
    queryKey: queryKeys.catalog.certificationBodiesAll,
    invalidateKey: queryKeys.catalog.certificationBodies,
    fetchAll: () => getCertificationBodies(true),
    searchText: (body) => [body.name, body.email, body.phone, CERTIFICATION_BODY_TYPE_LABELS[body.type] ?? ""],
    emptyForm: emptyBody,
    toForm: (body) => ({ name: body.name, type: body.type, email: body.email, phone: body.phone, isActive: body.isActive }),
    save: (data, id) => {
      const payload = {
        name: data.name.trim(),
        type: data.type,
        email: data.email.trim(),
        phone: data.phone.trim(),
        isActive: data.isActive,
      };
      return id ? updateCertificationBody(id, payload) : createCertificationBody(payload);
    },
    remove: (body) => deleteCertificationBody(body.id),
    article: "o",
    noun: "organismo",
  });
  const bodies = bodiesQuery.data ?? [];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Organismos (OCD/OCP) que solicitam propostas em nome do cliente. O contato fica gravado em cada proposta.
        </p>
        {canWrite && (
          <button type="button" onClick={() => openForm()} className={primaryButton}>
            <Plus className="h-4 w-4" />
            Adicionar organismo
          </button>
        )}
      </div>

      <div className="mb-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar organismo..." />
      </div>

      <Feedback message={message} error={error || (bodiesQuery.error ? errorText(bodiesQuery.error, "") : "")} />

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Contato</th>
                <th className="px-6 py-4">Situação</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {bodiesQuery.isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Carregando organismos...
                  </td>
                </tr>
              )}
              {!bodiesQuery.isLoading && filtered.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Nenhum organismo cadastrado.
                  </td>
                </tr>
              )}
              {filtered.map((body) => (
                <tr key={body.id} className="border-b border-border last:border-0 transition-colors hover:bg-accent/30">
                  <td className="px-6 py-4 font-medium">
                    {body.name}
                    {body.version ? (
                      <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        v{body.version}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-6 py-4">{CERTIFICATION_BODY_TYPE_LABELS[body.type] ?? "—"}</td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {[body.email, body.phone].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge active={body.isActive} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <VersionHistoryDialog
                        entityName={VERSIONED_ENTITIES.CertificationBody}
                        entityId={body.id}
                        title={body.name}
                        iconOnly
                      />
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            onClick={() => openForm(body)}
                            className={iconButton}
                            aria-label="Editar organismo"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(body)}
                            className={dangerIconButton}
                            aria-label="Excluir organismo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="sm:max-w-[480px]">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <DialogHeader className="mb-4">
              <div className="flex items-center justify-between gap-3 pr-6">
                <DialogTitle>{editingId ? "Editar organismo" : "Novo organismo"}</DialogTitle>
                {editingId && (
                  <VersionHistoryDialog
                    entityName={VERSIONED_ENTITIES.CertificationBody}
                    entityId={editingId}
                    title={form.name}
                  />
                )}
              </div>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Nome</label>
                  <input
                    value={form.name}
                    maxLength={120}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Nome do organismo"
                    className={inputClass}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Tipo</label>
                  <select
                    value={form.type}
                    onChange={(event) => setForm((current) => ({ ...current, type: Number(event.target.value) }))}
                    className={inputClass}
                  >
                    {Object.entries(CERTIFICATION_BODY_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted-foreground">E-mail</label>
                  <input
                    type="email"
                    value={form.email}
                    maxLength={180}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    placeholder="contato@organismo.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted-foreground">Telefone</label>
                  <input
                    value={form.phone}
                    maxLength={30}
                    onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                    placeholder="(11) 0000-0000"
                    className={inputClass}
                  />
                </div>
              </div>
              <p className="-mt-2 text-xs text-muted-foreground">
                E-mail e telefone pré-preenchem o contato do organismo nas propostas.
              </p>
              <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">Ativo</span>
                  <span className="block text-xs text-muted-foreground">Inativo não aparece em propostas novas.</span>
                </span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))}
                />
              </label>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
            <DialogFooter className="mt-6">
              <button type="button" onClick={closeForm} className={secondaryButton}>
                Cancelar
              </button>
              <button type="submit" disabled={!form.name.trim() || saveMutation.isPending} className={primaryButton}>
                <Save className="h-4 w-4" />
                {saveMutation.isPending ? "Salvando..." : "Salvar"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};

const OrganismosLaboratorios = () => {
  const { session } = useAuth();
  const role = session?.user.role;

  return (
    <AdminLayout title="Organismos e laboratórios">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Organismos e laboratórios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cadastros usados na solicitação da proposta.
        </p>
      </div>

      <Tabs defaultValue="organismos">
        <TabsList className="mb-6">
          <TabsTrigger value="organismos">Organismos certificadores</TabsTrigger>
          <TabsTrigger value="laboratorios">Laboratórios</TabsTrigger>
        </TabsList>
        <TabsContent value="organismos">
          <CertificationBodiesSection canWrite={canManageCertificationBodies(role)} />
        </TabsContent>
        <TabsContent value="laboratorios">
          <LaboratoriesSection canWrite={canManageCatalog(role)} />
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
};

export default OrganismosLaboratorios;
