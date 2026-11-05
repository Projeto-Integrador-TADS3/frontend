import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import RichTextEditor from "@/components/RichTextEditor";
import AuditHistoryLink from "@/components/AuditHistoryLink";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { ChevronLeft, ChevronRight, Pencil, Plus, Save, Search, Trash2 } from "lucide-react";
import {
  AUDIT_ENTITIES,
  CriticalAnalysisDto,
  formatHours,
  VERSIONED_ENTITIES,
  createCriticalAnalysis,
  deleteCriticalAnalysis,
  getCriticalAnalyses,
  updateCriticalAnalysis,
} from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const emptyForm = {
  title: "",
  content: "",
  engineerHours: "0",
  technicianHours: "0",
};

const isValidHours = (value: string) => value.trim() !== "" && Number(value) >= 0;

const AnalisesCriticas = () => {
  const [analyses, setAnalyses] = useState<CriticalAnalysisDto[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingAnalysisId, setEditingAnalysisId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const loadAnalyses = () => {
    setIsLoading(true);
    setErrorMessage("");

    getCriticalAnalyses()
      .then(setAnalyses)
      .catch((error) => {
        setErrorMessage(
          error instanceof Error ? error.message : "Não foi possível carregar as análises críticas.",
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadAnalyses();
  }, []);

  const filteredAnalyses = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return analyses;
    }

    return analyses.filter((analysis) => analysis.title.toLowerCase().includes(term));
  }, [analyses, search]);

  const canSubmit =
    form.title.trim() &&
    form.content.trim() &&
    isValidHours(form.engineerHours) &&
    isValidHours(form.technicianHours) &&
    !isSubmitting;

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingAnalysisId(null);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const openEditForm = (analysis: CriticalAnalysisDto) => {
    setForm({
      title: analysis.title,
      content: analysis.content,
      engineerHours: String(analysis.engineerHours ?? 0),
      technicianHours: String(analysis.technicianHours ?? 0),
    });
    setEditingAnalysisId(analysis.id);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const closeForm = () => {
    setForm(emptyForm);
    setEditingAnalysisId(null);
    setIsFormOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage(
        "Preencha título, conteúdo e as horas (0 ou mais) do engenheiro e do técnico.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        engineerHours: Number(form.engineerHours),
        technicianHours: Number(form.technicianHours),
      };

      if (editingAnalysisId) {
        const updated = await updateCriticalAnalysis(editingAnalysisId, payload);
        setAnalyses((current) =>
          current.map((analysis) => (analysis.id === updated.id ? updated : analysis)),
        );
        setMessage("Análise crítica atualizada com sucesso.");
      } else {
        const created = await createCriticalAnalysis(payload);
        setAnalyses((current) => [created, ...current]);
        setMessage("Análise crítica cadastrada com sucesso.");
      }

      closeForm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar a análise crítica.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (analysis: CriticalAnalysisDto) => {
    const confirmed = window.confirm(`Excluir a análise crítica "${analysis.title}"?`);

    if (!confirmed) {
      return;
    }

    setMessage("");
    setErrorMessage("");

    try {
      await deleteCriticalAnalysis(analysis.id);
      setAnalyses((current) => current.filter((item) => item.id !== analysis.id));
      setMessage("Análise crítica excluída com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir a análise crítica.",
      );
    }
  };

  return (
    <AdminLayout title="Análises Críticas">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Análises Críticas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Análises que podem ser reutilizadas por vários equipamentos.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Adicionar Análise Crítica
        </button>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="sm:max-w-[640px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
                <DialogTitle>
                  {editingAnalysisId ? "Editar análise crítica" : "Nova análise crítica"}
                </DialogTitle>
                {editingAnalysisId && (
                  <div className="flex items-center gap-3">
                    <VersionHistoryDialog
                      entityName={VERSIONED_ENTITIES.CriticalAnalysis}
                      entityId={editingAnalysisId}
                      title={form.title}
                    />
                    <AuditHistoryLink
                      entityName={AUDIT_ENTITIES.CriticalAnalysis}
                      entityId={editingAnalysisId}
                    />
                  </div>
                )}
              </div>
            </DialogHeader>

            <div className="grid gap-4 py-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Título</label>
                <input
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="Ex: Risco elétrico padrão"
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["engineerHours", "Horas do engenheiro"],
                    ["technicianHours", "Horas do técnico"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">{label}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form[field]}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, [field]: event.target.value }))
                      }
                      className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Conteúdo</label>
                <RichTextEditor
                  value={form.content}
                  onChange={(content) => setForm((current) => ({ ...current, content }))}
                  placeholder="Descreva a análise crítica..."
                />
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
          placeholder="Buscar análise crítica..."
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
                <th className="px-6 py-4">Título</th>
                <th className="px-6 py-4">Horas do engenheiro</th>
                <th className="px-6 py-4">Horas do técnico</th>
                <th className="px-6 py-4">Versão</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Carregando análises críticas...
                  </td>
                </tr>
              )}

              {!isLoading && filteredAnalyses.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={5}>
                    Nenhuma análise crítica encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredAnalyses.map((analysis) => (
                  <tr
                    key={analysis.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4 font-medium">{analysis.title}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {formatHours(analysis.engineerHours)}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {formatHours(analysis.technicianHours)}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {analysis.version ? `v${analysis.version}` : "-"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <VersionHistoryDialog
                          entityName={VERSIONED_ENTITIES.CriticalAnalysis}
                          entityId={analysis.id}
                          title={analysis.title}
                          iconOnly
                        />
                        <button
                          type="button"
                          onClick={() => openEditForm(analysis)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          aria-label="Editar análise crítica"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(analysis)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Excluir análise crítica"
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
            Mostrando {filteredAnalyses.length} de {analyses.length} análises críticas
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

export default AnalisesCriticas;
