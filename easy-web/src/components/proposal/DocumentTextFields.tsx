import { RotateCcw } from "lucide-react";
import { ProposalClauseEditor } from "@/components/proposal/ClauseEditors";
import { useTokenInsertion } from "@/hooks/use-token-insertion";
import type { DocumentTextSetDto } from "@/lib/catalog";
import { buildDeliverablesView, TOKEN_HELP, type OverrideDraft } from "@/lib/proposal-document";

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground disabled:cursor-not-allowed disabled:bg-muted/50";

const TextArea = ({
  label,
  value,
  baseline,
  rows,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  baseline: string;
  rows: number;
  disabled?: boolean;
  onChange: (value: string) => void;
}) => {
  const changed = value.trim() !== baseline.trim();
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium">
        <span>
          {label}
          {changed && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800">Editado</span>}
        </span>
        {changed && !disabled && (
          <button type="button" onClick={(e) => { e.preventDefault(); onChange(baseline); }} className="inline-flex items-center gap-1 font-normal text-muted-foreground hover:text-foreground">
            <RotateCcw className="h-3 w-3" />
            voltar ao modelo
          </button>
        )}
      </span>
      <textarea data-token-field className={`${inputClass} resize-y leading-relaxed`} rows={rows} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
};

interface DocumentTextFieldsProps {
  /** Textos do modelo no idioma da proposta: base de comparação ("voltar ao modelo", cláusulas editadas). */
  texts: DocumentTextSetDto;
  /** Campos que os textos podem usar entre chaves ({cliente}...). */
  allowedTokens: readonly string[];
  /** Entregáveis da proposta: o aviso da homologação Anatel só entra com Selo ou Certificado Anatel. */
  deliverables: number[];
  draft: OverrideDraft;
  onChange: (draft: OverrideDraft) => void;
  disabled?: boolean;
}

/**
 * Campos de texto do documento (abertura, cláusulas, aviso Anatel e fechamento) com inserção de campos.
 * Não depende do documento da proposta: serve ao editor da tela do documento e aos formulários de
 * criação e revisão.
 */
const DocumentTextFields = ({ texts, allowedTokens, deliverables, draft, onChange, disabled }: DocumentTextFieldsProps) => {
  const { containerRef, insert } = useTokenInsertion();
  const hasAnatel = buildDeliverablesView(deliverables).hasAnatel;

  return (
    <div ref={containerRef} className="space-y-5">
      <div>
        <p className="mb-1.5 text-xs font-medium">Inserir campo onde o cursor estava</p>
        <div className="flex flex-wrap gap-1.5">
          {allowedTokens.map((token) => (
            <button
              key={token}
              type="button"
              disabled={disabled}
              title={TOKEN_HELP[token]}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(token)}
              className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {`{${token}}`}
            </button>
          ))}
        </div>
      </div>

      <TextArea label="Abertura" value={draft.intro} baseline={texts.intro} rows={4} disabled={disabled} onChange={(intro) => onChange({ ...draft, intro })} />

      <ProposalClauseEditor
        clauses={draft.clauses}
        template={texts.clauses ?? []}
        disabled={disabled}
        onChange={(clauses) => onChange({ ...draft, clauses })}
      />

      {hasAnatel && (
        <TextArea label="Aviso da homologação Anatel" value={draft.anatelNotice} baseline={texts.anatelNotice} rows={4} disabled={disabled} onChange={(anatelNotice) => onChange({ ...draft, anatelNotice })} />
      )}
      <TextArea label="Fechamento" value={draft.closing} baseline={texts.closing} rows={3} disabled={disabled} onChange={(closing) => onChange({ ...draft, closing })} />
    </div>
  );
};

/** Problemas do rascunho que a API também recusaria. */
export const DraftIssues = ({ issues }: { issues: string[] }) =>
  issues.length > 0 ? (
    <ul className="list-disc rounded-lg border border-red-200 bg-red-50 px-6 py-2 text-xs text-red-600">
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  ) : null;

export default DocumentTextFields;
