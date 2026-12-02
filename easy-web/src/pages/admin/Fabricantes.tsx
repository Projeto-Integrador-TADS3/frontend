import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { ChevronLeft, ChevronRight, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  ManufacturerDto,
  createManufacturer,
  deleteManufacturer,
  getManufacturers,
  updateManufacturer,
  VERSIONED_ENTITIES,
} from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { canManageCatalog } from "@/lib/roles";

const emptyForm = {
  name: "",
};

const Fabricantes = () => {
  const { session } = useAuth();
  /** Engenheiro e Admin mantêm fabricantes; o Comercial só visualiza. */
  const canWrite = canManageCatalog(session?.user.role);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingManufacturerId, setEditingManufacturerId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const loadManufacturers = () => {
    setIsLoading(true);
    setErrorMessage("");

    getManufacturers()
      .then(setManufacturers)
      .catch((error) => {
        setErrorMessage(
          error instanceof Error ? error.message : "Não foi possível carregar fabricantes.",
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadManufacturers();
  }, []);

  const filteredManufacturers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return manufacturers;
    }

    return manufacturers.filter((manufacturer) =>
      [manufacturer.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [manufacturers, search]);

  const canSubmit =
    form.name.trim() &&
    !isSubmitting;

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingManufacturerId(null);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const openEditForm = (manufacturer: ManufacturerDto) => {
    setForm({
      name: manufacturer.name,
    });
    setEditingManufacturerId(manufacturer.id);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const closeForm = () => {
    setForm(emptyForm);
    setEditingManufacturerId(null);
    setIsFormOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha todos os campos do fabricante.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
      };

      if (editingManufacturerId) {
        const updated = await updateManufacturer(editingManufacturerId, payload);
        setManufacturers((current) =>
          current.map((manufacturer) => (manufacturer.id === updated.id ? updated : manufacturer)),
        );
        setMessage("Fabricante atualizado com sucesso.");
      } else {
        const created = await createManufacturer(payload);
        setManufacturers((current) => [created, ...current]);
        setMessage("Fabricante cadastrado com sucesso.");
      }

      closeForm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar o fabricante.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (manufacturer: ManufacturerDto) => {
    const confirmed = window.confirm(`Excluir o fabricante ${manufacturer.name}?`);

    if (!confirmed) {
      return;
    }

    setMessage("");
    setErrorMessage("");

    try {
      await deleteManufacturer(manufacturer.id);
      setManufacturers((current) => current.filter((item) => item.id !== manufacturer.id));
      setMessage("Fabricante excluído com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir o fabricante.",
      );
    }
  };

  return (
    <AdminLayout title="Fabricantes">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Fabricantes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {canWrite
              ? "Consulte e mantenha os fabricantes cadastrados no sistema."
              : "Consulte os fabricantes cadastrados. Somente Engenheiro e Admin alteram este cadastro."}
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar Fabricante
          </button>
        )}
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="sm:max-w-[425px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <div className="flex items-center justify-between gap-3 pr-6">
                <DialogTitle>{editingManufacturerId ? "Editar fabricante" : "Novo fabricante"}</DialogTitle>
                {editingManufacturerId && (
                  <VersionHistoryDialog
                    entityName={VERSIONED_ENTITIES.Manufacturer}
                    entityId={editingManufacturerId}
                    title={form.name}
                  />
                )}
              </div>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Nome do fabricante"
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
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
          placeholder="Buscar fabricante..."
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
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={2}>
                    Carregando fabricantes...
                  </td>
                </tr>
              )}

              {!isLoading && filteredManufacturers.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={2}>
                    Nenhum fabricante encontrado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredManufacturers.map((manufacturer) => (
                  <tr
                    key={manufacturer.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4 font-medium">
                      {manufacturer.name}
                      {manufacturer.version ? (
                        <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          v{manufacturer.version}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <VersionHistoryDialog
                          entityName={VERSIONED_ENTITIES.Manufacturer}
                          entityId={manufacturer.id}
                          title={manufacturer.name}
                          iconOnly
                        />
                        {canWrite && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditForm(manufacturer)}
                              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                              aria-label="Editar fabricante"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(manufacturer)}
                              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                              aria-label="Excluir fabricante"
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

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredManufacturers.length} de {manufacturers.length} fabricantes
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

export default Fabricantes;
