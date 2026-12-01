import { useMemo } from "react";
import { RotateCcw, Save, X } from "lucide-react";
import DocumentTextFields, { DraftIssues } from "@/components/proposal/DocumentTextFields";
import { formatDateTime, type DocumentTextSetDto } from "@/lib/catalog";
import { listDraftIssues, type OverrideDraft } from "@/lib/proposal-document";

interface DocumentContentEditorProps {
  /** Textos do modelo congelado na proposta, no idioma dela. */
  texts: DocumentTextSetDto;
  allowedTokens: string[];
  deliverables: number[];
  draft: OverrideDraft;
  dirty: boolean;
  /** Já existe ajuste salvo nesta proposta (habilita "Restaurar o modelo"). */
  hasOverride: boolean;
  /** Quem ajustou e quando, se houver ajuste salvo. */
  overrideInfo?: { updatedByName: string; updatedAt: string | null } | null;
  onChange: (draft: OverrideDraft) => void;
  onSave: () => void;
  onReset: () => void;
  onClose: () => void;
  saving: boolean;
  error: string;
  /** A edição expirou ou foi assumida por outra pessoa: não dá mais para salvar. */
  lockLost: boolean;
}

/** Painel do comercial para ajustar os textos e as cláusulas desta proposta, sem alterar o modelo da empresa. */
const DocumentContentEditor = ({
  texts,
  allowedTokens,
  deliverables,
  draft,
  dirty,
  hasOverride,
  overrideInfo,
  onChange,
  onSave,
  onReset,
  onClose,
  saving,
  error,
  lockLost,
}: DocumentContentEditorProps) => {
  const issues = useMemo(() => listDraftIssues(draft, allowedTokens), [draft, allowedTokens]);

  return (
    <div className="flex max-h-[calc(100vh-6rem)] flex-col rounded-xl border border-border bg-card" data-testid="document-content-editor">
      <div className="flex items-start justify-between gap-3 border-b border-border p-4">
        <div>
          <h2 className="font-heading text-base font-semibold">Textos desta proposta</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ajuste cláusulas e textos só aqui. O modelo da empresa não muda. Enquanto este editor está aberto, ninguém mais edita esta proposta.
          </p>
          {overrideInfo && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Ajustado por {overrideInfo.updatedByName || "—"} em {formatDateTime(overrideInfo.updatedAt)}.
            </p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar editor" className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <DocumentTextFields texts={texts} allowedTokens={allowedTokens} deliverables={deliverables} draft={draft} onChange={onChange} />
      </div>

      <div className="space-y-2 border-t border-border p-4">
        <DraftIssues issues={issues} />
        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}{lockLost ? " Feche o editor e abra de novo para continuar." : ""}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!hasOverride || saving || lockLost}
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar o modelo
          </button>
          <button
            type="button"
            disabled={!dirty || issues.length > 0 || saving || lockLost}
            onClick={onSave}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar ajustes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocumentContentEditor;
