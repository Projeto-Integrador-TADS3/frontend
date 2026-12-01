import { useMemo } from "react";
import { AlertTriangle, ChevronDown, RotateCcw } from "lucide-react";
import DocumentTextFields, { DraftIssues } from "@/components/proposal/DocumentTextFields";
import type { DocumentTextSetDto } from "@/lib/catalog";
import { countDraftChanges, describeDraftChanges, listDraftIssues, type OverrideDraft } from "@/lib/proposal-document";
import { cn } from "@/lib/utils";

export const DOCUMENT_TEXTS_SECTION_ID = "document-texts-section";

interface DocumentTextsSectionProps {
  /** Número do passo (tela de nova proposta); sem ele, o título fica compacto (janela de revisão). */
  step?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  /** Mensagem quando o modelo da empresa não pôde ser carregado. */
  error?: string;
  /** O Admin ainda não configurou a empresa: valem os textos padrão do sistema. */
  notConfigured?: boolean;
  /** Textos do modelo no idioma da proposta; indefinido enquanto carrega. */
  texts?: DocumentTextSetDto;
  allowedTokens: readonly string[];
  deliverables: number[];
  draft?: OverrideDraft;
  onChange: (draft: OverrideDraft) => void;
  /** Volta o rascunho ao modelo da empresa. */
  onRestoreModel: () => void;
  disabled?: boolean;
  /** Frase extra sob a explicação (por exemplo, o que a revisão herda). */
  hint?: string;
}

/**
 * Seção "Textos e cláusulas do documento" dos formulários de criação e revisão: fechada por padrão, com a
 * explicação e o status ("Padrão do modelo" ou "N ajustes") sempre à vista. Usa o mesmo editor da tela do documento.
 */
const DocumentTextsSection = ({
  step,
  open,
  onOpenChange,
  loading,
  error,
  notConfigured,
  texts,
  allowedTokens,
  deliverables,
  draft,
  onChange,
  onRestoreModel,
  disabled,
  hint,
}: DocumentTextsSectionProps) => {
  const changes = texts && draft ? countDraftChanges(draft, texts) : 0;
  const issues = useMemo(() => (draft ? listDraftIssues(draft, allowedTokens) : []), [draft, allowedTokens]);
  const compact = step === undefined;
  const panelId = `${DOCUMENT_TEXTS_SECTION_ID}-panel`;

  return (
    <section id={DOCUMENT_TEXTS_SECTION_ID} className="scroll-mt-24" data-testid="document-texts-section">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
        className={cn(
          "flex w-full items-start gap-3 rounded-lg text-left",
          compact ? "border border-border px-4 py-3 transition-colors hover:bg-accent/40" : "py-1",
        )}
      >
        {step !== undefined && (
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
            {step}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className={cn("block font-heading", compact ? "text-sm font-semibold uppercase tracking-wide text-muted-foreground" : "text-lg font-semibold text-foreground")}>
            Textos e cláusulas do documento
          </span>
          <span className="block text-sm text-muted-foreground">Opcional. Ajuste só esta proposta; o modelo da empresa não muda.</span>
        </span>
        <span
          className={cn(
            "mt-1 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            changes > 0 ? "bg-amber-100 text-amber-800" : "bg-muted text-muted-foreground",
          )}
          data-testid="document-texts-status"
        >
          {texts && draft ? describeDraftChanges(changes) : loading ? "Carregando..." : "Indisponível"}
        </span>
        <ChevronDown className={cn("mt-1.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div id={panelId} className={cn("mt-3 space-y-4 rounded-xl border border-border bg-card p-4", step !== undefined && "ml-10")}>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

          {notConfigured && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              O Admin ainda não configurou o modelo da proposta. Você pode ajustar os textos mesmo assim, partindo dos textos padrão do sistema, mas o PDF só sai depois que a empresa for configurada.
            </p>
          )}

          {loading && <p className="py-4 text-center text-sm text-muted-foreground">Carregando o modelo da empresa...</p>}
          {!loading && error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

          {texts && draft && (
            <>
              <DocumentTextFields
                texts={texts}
                allowedTokens={allowedTokens}
                deliverables={deliverables}
                draft={draft}
                onChange={onChange}
                disabled={disabled}
              />
              <DraftIssues issues={issues} />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={disabled || changes === 0}
                  onClick={onRestoreModel}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Voltar tudo ao modelo
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};

export default DocumentTextsSection;
