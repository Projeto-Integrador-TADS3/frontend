import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import ProposalDocument from "@/components/proposal/ProposalDocument";
import type { ProposalDocumentDto } from "@/lib/catalog";

interface DocumentPageProps {
  doc?: ProposalDocumentDto;
  isLoading: boolean;
  error: unknown;
  /** Barra de ações (some na impressão). */
  toolbar: React.ReactNode;
  /** Avisos acima da folha (somem na impressão). */
  notices?: React.ReactNode;
  /** Painel lateral (editor de textos). Some na impressão. */
  aside?: React.ReactNode;
}

/** Moldura comum do documento: fundo cinza, barra de ações e a folha A4. Tudo, menos a folha, some ao imprimir. */
const DocumentPage = ({ doc, isLoading, error, toolbar, notices, aside }: DocumentPageProps) => {
  // O navegador usa o título da página como nome do arquivo ao salvar em PDF.
  useEffect(() => {
    if (!doc) return;
    const previous = document.title;
    document.title = `Proposta ${doc.proposal.displayCode}`;
    return () => {
      document.title = previous;
    };
  }, [doc]);

  return (
    <div className="min-h-screen bg-[#e9ebee] print:bg-white">
      <div className="doc-no-print sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-[230mm] flex-wrap items-center justify-between gap-3 px-4 py-3">{toolbar}</div>
      </div>

      <div className="px-3 py-6 print:p-0">
        <div className="doc-no-print mx-auto mb-4 max-w-[210mm] space-y-3">
          {isLoading && (
            <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Carregando documento...
            </p>
          )}
          {error ? (
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <AlertTriangle className="mx-auto mb-2 h-5 w-5 text-amber-600" />
              <p className="text-sm font-semibold">Não foi possível abrir o documento</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "Tente novamente em instantes."}
              </p>
            </div>
          ) : null}
          {notices}
        </div>

        {doc && (
          <div className={aside ? "mx-auto flex max-w-[1380px] flex-col items-start gap-6 xl:flex-row" : ""}>
            {aside && <aside className="doc-no-print w-full shrink-0 xl:sticky xl:top-20 xl:w-[460px]">{aside}</aside>}
            <div className="min-w-0 flex-1 overflow-x-auto print:overflow-visible">
              <ProposalDocument doc={doc} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentPage;
