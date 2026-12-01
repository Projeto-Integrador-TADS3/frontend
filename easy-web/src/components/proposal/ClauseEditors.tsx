import { ArrowDown, ArrowUp, Lock, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { DocumentClauseDto, DocumentOverrideClauseDto } from "@/lib/catalog";
import { moveItem, newClauseId } from "@/lib/clause-list";
import { CLAUSE_TEXT_LIMIT, CLAUSE_TITLE_LIMIT, MAX_CLAUSES } from "@/lib/document-limits";
import { isClauseEdited } from "@/lib/proposal-document";
import { cn } from "@/lib/utils";


const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground disabled:cursor-not-allowed disabled:bg-muted/50 disabled:text-muted-foreground";
const iconButton =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30";
const addButton =
  "inline-flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40";

const Badge = ({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "info" | "warn" }) => (
  <span
    className={cn(
      "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
      tone === "muted" && "bg-muted text-muted-foreground",
      tone === "info" && "bg-sky-100 text-sky-800",
      tone === "warn" && "bg-amber-100 text-amber-800",
    )}
  >
    {children}
  </span>
);

const Counter = ({ value, limit }: { value: number; limit: number }) => (
  <span className={cn("text-[11px] text-muted-foreground", value > limit && "text-destructive")}>
    {value}/{limit}
  </span>
);

// ---- Modelo (Admin): biblioteca de cláusulas ----------------------------------------

interface ModelClauseEditorProps {
  clauses: DocumentClauseDto[];
  onChange: (clauses: DocumentClauseDto[]) => void;
  /** Cláusulas padrão do sistema, para "Restaurar padrão". */
  defaults: DocumentClauseDto[];
}

/** Cláusulas do modelo: título, texto, ordem, se é obrigatória e se vem ligada por padrão nas propostas. */
export const ModelClauseEditor = ({ clauses, onChange, defaults }: ModelClauseEditorProps) => {
  const patch = (index: number, changes: Partial<DocumentClauseDto>) =>
    onChange(clauses.map((clause, i) => (i === index ? { ...clause, ...changes } : clause)));

  const restoreDefaults = () => {
    if (window.confirm("Voltar as cláusulas ao padrão do sistema? As alterações feitas aqui só valem depois de salvar.")) {
      onChange(defaults.map((clause) => ({ ...clause })));
    }
  };

  return (
    <div className="space-y-3" data-testid="model-clause-editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium">
          Condições gerais <span className="font-normal text-muted-foreground">· {clauses.length}/{MAX_CLAUSES}</span>
        </p>
        <button type="button" onClick={restoreDefaults} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <RotateCcw className="h-3 w-3" />
          restaurar padrão
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        O comercial pode desligar ou editar cada cláusula só na proposta dele. Marque <strong>Obrigatória</strong> para
        destacar as cláusulas que normalmente não saem: a tela do comercial avisa, mas não bloqueia. Desmarque <strong>Ligada por padrão</strong> para uma cláusula
        opcional, que começa desligada nas propostas novas.
      </p>

      {clauses.length === 0 && (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
          Nenhuma cláusula. O documento sai sem a seção de condições gerais.
        </p>
      )}

      <ol className="space-y-3">
        {clauses.map((clause, index) => (
          <li key={clause.id} className="rounded-lg border border-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                  {index + 1}
                </span>
                {clause.isRequired && <Badge tone="warn">Obrigatória</Badge>}
              </div>
              <div className="flex gap-1">
                <button type="button" className={iconButton} aria-label="Mover cláusula para cima" disabled={index === 0} onClick={() => onChange(moveItem(clauses, index, -1))}>
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" className={iconButton} aria-label="Mover cláusula para baixo" disabled={index === clauses.length - 1} onClick={() => onChange(moveItem(clauses, index, 1))}>
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={`${iconButton} hover:!text-destructive`}
                  aria-label="Remover cláusula"
                  onClick={() => window.confirm(`Remover a cláusula "${clause.title || clause.text.slice(0, 30)}"?`) && onChange(clauses.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <label className="mb-2 block">
              <span className="mb-1 flex justify-between text-[11px] font-medium">
                Título <Counter value={clause.title.length} limit={CLAUSE_TITLE_LIMIT} />
              </span>
              <input data-token-field className={inputClass} value={clause.title} maxLength={CLAUSE_TITLE_LIMIT + 20} placeholder="Ex.: Validade da proposta" onChange={(e) => patch(index, { title: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 flex justify-between text-[11px] font-medium">
                Texto <Counter value={clause.text.length} limit={CLAUSE_TEXT_LIMIT} />
              </span>
              <textarea data-token-field className={`${inputClass} resize-y leading-relaxed`} rows={3} value={clause.text} onChange={(e) => patch(index, { text: e.target.value })} />
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <label className="flex items-center gap-2 text-xs">
                <Switch
                  checked={clause.isRequired}
                  onCheckedChange={(checked) => patch(index, { isRequired: checked, isEnabledByDefault: checked ? true : clause.isEnabledByDefault })}
                />
                Obrigatória
              </label>
              <label className={cn("flex items-center gap-2 text-xs", clause.isRequired && "opacity-50")}>
                <Switch
                  checked={clause.isRequired || clause.isEnabledByDefault}
                  disabled={clause.isRequired}
                  onCheckedChange={(checked) => patch(index, { isEnabledByDefault: checked })}
                />
                Ligada por padrão
              </label>
            </div>
          </li>
        ))}
      </ol>

      <button
        type="button"
        className={addButton}
        disabled={clauses.length >= MAX_CLAUSES}
        onClick={() => onChange([...clauses, { id: newClauseId(), title: "", text: "", isRequired: false, isEnabledByDefault: true }])}
      >
        <Plus className="h-4 w-4" />
        Adicionar cláusula
      </button>
    </div>
  );
};

// ---- Proposta (Comercial): ajuste só desta proposta ---------------------------------

interface ProposalClauseEditorProps {
  clauses: DocumentOverrideClauseDto[];
  onChange: (clauses: DocumentOverrideClauseDto[]) => void;
  /** Cláusulas do modelo congelado na proposta. */
  template: DocumentClauseDto[];
  disabled?: boolean;
}

/** Cláusulas de uma proposta: liga, desliga, edita, reordena e cria cláusulas sem tocar no modelo. */
export const ProposalClauseEditor = ({ clauses, onChange, template, disabled }: ProposalClauseEditorProps) => {
  const patch = (index: number, changes: Partial<DocumentOverrideClauseDto>) =>
    onChange(clauses.map((clause, i) => (i === index ? { ...clause, ...changes } : clause)));

  return (
    <div className="space-y-3" data-testid="proposal-clause-editor">
      <p className="text-xs font-medium">
        Condições gerais <span className="font-normal text-muted-foreground">· {clauses.filter((c) => c.enabled).length} ligadas de {clauses.length}</span>
      </p>

      <ol className="space-y-2">
        {clauses.map((clause, index) => {
          const original = template.find((c) => c.id === clause.id);
          const edited = isClauseEdited(clause, template);
          const rowDisabled = disabled;
          return (
            <li key={clause.id} className={cn("rounded-lg border p-3 transition-colors", clause.enabled ? "border-border" : "border-dashed border-border bg-muted/30")}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Switch
                    checked={clause.enabled}
                    disabled={rowDisabled}
                    aria-label={`Incluir a cláusula ${clause.title || index + 1}`}
                    onCheckedChange={(checked) => patch(index, { enabled: checked })}
                  />
                  <span className={cn("text-xs font-semibold", !clause.enabled && "text-muted-foreground line-through")}>
                    {clause.title || "Sem título"}
                  </span>
                  {original?.isRequired && (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-800"
                      title="O modelo marca esta cláusula como obrigatória. Você pode ajustá-la, mas confira se ela deve mesmo mudar."
                    >
                      <Lock className="h-3 w-3" /> Obrigatória no modelo
                    </span>
                  )}
                  {clause.isCustom && <Badge tone="info">Só desta proposta</Badge>}
                  {edited && <Badge tone="warn">Editada</Badge>}
                  {!clause.enabled && <Badge>Desligada</Badge>}
                </div>
                <div className="flex gap-1">
                  {edited && original && (
                    <button
                      type="button"
                      className={iconButton}
                      disabled={disabled}
                      aria-label="Voltar ao texto do modelo"
                      title="Voltar ao texto do modelo"
                      onClick={() => patch(index, { title: original.title, text: original.text })}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" className={iconButton} aria-label="Mover para cima" disabled={disabled || index === 0} onClick={() => onChange(moveItem(clauses, index, -1))}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconButton} aria-label="Mover para baixo" disabled={disabled || index === clauses.length - 1} onClick={() => onChange(moveItem(clauses, index, 1))}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  {clause.isCustom && (
                    <button type="button" className={`${iconButton} hover:!text-destructive`} aria-label="Remover cláusula" disabled={disabled} onClick={() => onChange(clauses.filter((_, i) => i !== index))}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {clause.enabled && (
                <div className="space-y-2">
                  <input data-token-field className={inputClass} disabled={rowDisabled} value={clause.title} maxLength={CLAUSE_TITLE_LIMIT + 20} placeholder="Título" onChange={(e) => patch(index, { title: e.target.value })} />
                  <textarea data-token-field className={`${inputClass} resize-y leading-relaxed`} disabled={rowDisabled} rows={3} value={clause.text} onChange={(e) => patch(index, { text: e.target.value })} />
                  {clause.text.length > CLAUSE_TEXT_LIMIT && <p className="text-[11px] text-destructive">O texto passa de {CLAUSE_TEXT_LIMIT} caracteres.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        className={addButton}
        disabled={disabled || clauses.length >= MAX_CLAUSES}
        onClick={() => onChange([...clauses, { id: newClauseId(), title: "", text: "", enabled: true, isCustom: true }])}
      >
        <Plus className="h-4 w-4" />
        Adicionar cláusula só nesta proposta
      </button>
    </div>
  );
};
