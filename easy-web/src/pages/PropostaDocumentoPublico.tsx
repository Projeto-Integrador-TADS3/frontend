import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import DocumentPage from "@/components/proposal/DocumentPage";
import { getPublicProposalDocument, registerPublicDocumentDownload } from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";

/** Documento da proposta para o cliente (sem login), aberto pelo mesmo link assinado da proposta. */
const PropostaDocumentoPublico = () => {
  const { token = "" } = useParams();
  const documentQuery = useQuery({
    queryKey: queryKeys.publicProposalDocument(token),
    queryFn: () => getPublicProposalDocument(token),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const toolbar = (
    <>
      <Link
        to={`/p/${encodeURIComponent(token)}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para a proposta
      </Link>
      <button
        type="button"
        disabled={!documentQuery.data}
        onClick={() => {
          void registerPublicDocumentDownload(token, documentQuery.data?.proposal.client.contact?.name);
          window.print();
        }}
        className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Printer className="h-4 w-4" />
        Baixar PDF
      </button>
    </>
  );

  return (
    <DocumentPage
      doc={documentQuery.data}
      isLoading={documentQuery.isLoading}
      error={documentQuery.error}
      toolbar={toolbar}
      notices={
        documentQuery.data && (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
            Na janela de impressão, escolha “Salvar como PDF” e desmarque “Cabeçalhos e rodapés” para um resultado limpo.
          </p>
        )
      }
    />
  );
};

export default PropostaDocumentoPublico;
