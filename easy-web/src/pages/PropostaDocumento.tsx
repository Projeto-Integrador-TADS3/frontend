import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Info, Lock, PencilLine, Printer, RefreshCw, Settings2 } from "lucide-react";
import DocumentContentEditor from "@/components/proposal/DocumentContentEditor";
import UnsavedChangesGuard from "@/components/UnsavedChangesGuard";
import DocumentPage from "@/components/proposal/DocumentPage";
import { useAuth } from "@/contexts/AuthContext";
import { useProposalEditLock } from "@/hooks/use-proposal-edit-lock";
import {
  formatDateTime,
  generateProposalDocument,
  getProposal,
  getProposalDocument,
  isLockActive,
  ProposalLockedError,
  resetProposalDocumentOverride,
  saveProposalDocumentOverride,
  type ProposalDocumentDto,
} from "@/lib/catalog";
import {
  draftFromDocument,
  draftToOverride,
  draftToPayload,
  isDraftDirty,
  type OverrideDraft,
} from "@/lib/proposal-document";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { isAdmin } from "@/lib/roles";

const primaryButton =
  "inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-input px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

/** Documento da proposta para a equipe (Comercial e Admin): prévia, geração do PDF e atualização dos textos. */
const PropostaDocumento = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const admin = isAdmin(session?.user.role);

  const documentQuery = useQuery({
    queryKey: queryKeys.proposalDocument(id),
    queryFn: () => getProposalDocument(id),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const stored = documentQuery.data;

  // Quem está editando a proposta (trava de edição): só uma pessoa por vez altera os textos.
  const proposalQuery = useQuery({
    queryKey: queryKeys.proposal(id),
    queryFn: () => getProposal(id),
    refetchInterval: LIVE_REFETCH_INTERVAL,
  });
  const holder = proposalQuery.data?.editLock;
  const lockedByOther = isLockActive(holder) && !holder?.isMine;
  const editLock = useProposalEditLock(id);
  const [draft, setDraft] = useState<OverrideDraft | null>(null);
  const [editError, setEditError] = useState("");
  const editing = draft !== null;

  // Enquanto edita, a folha mostra o rascunho ao vivo; fora disso, o que está salvo.
  const doc: ProposalDocumentDto | undefined = useMemo(
    () => (stored && draft ? { ...stored, override: draftToOverride(draft, stored.template) } : stored),
    [stored, draft],
  );

  const applyDocument = (updated: ProposalDocumentDto) => {
    queryClient.setQueryData(queryKeys.proposalDocument(id), updated);
    queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
  };

  const saveContent = useMutation({
    mutationFn: (value: OverrideDraft) => saveProposalDocumentOverride(id, draftToPayload(value, stored!.template)),
    onMutate: () => setEditError(""),
    onSuccess: (updated) => {
      applyDocument(updated);
      finishEditing();
    },
    onError: (err) => setEditError(err instanceof Error ? err.message : "Não foi possível salvar os ajustes."),
  });

  const resetContent = useMutation({
    mutationFn: () => resetProposalDocumentOverride(id),
    onMutate: () => setEditError(""),
    onSuccess: (updated) => {
      applyDocument(updated);
      finishEditing();
    },
    onError: (err) => setEditError(err instanceof Error ? err.message : "Não foi possível restaurar o modelo."),
  });

  const [opening, setOpening] = useState(false);

  const startEditing = async () => {
    if (!stored) return;
    const force = lockedByOther && admin;
    if (
      force &&
      !window.confirm(
        `${holder?.userName} está editando esta proposta. Assumir a edição? As alterações que essa pessoa ainda não salvou serão perdidas.`,
      )
    ) {
      return;
    }

    setOpening(true);
    setEditError("");
    try {
      await editLock.acquire(force);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
      setDraft(draftFromDocument(stored));
    } catch (err) {
      setEditError(err instanceof ProposalLockedError || err instanceof Error ? err.message : "Não foi possível abrir a edição.");
      queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
    } finally {
      setOpening(false);
    }
  };

  /** Fecha o editor e libera a edição para outra pessoa. A confirmação de alterações não salvas fica a cargo do aviso de saída. */
  const finishEditing = () => {
    editLock.release();
    setDraft(null);
    setEditError("");
    queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
  };

  const closeEditing = () => {
    if (!stored || !draft || !isDraftDirty(stored, draft) || window.confirm("Descartar os ajustes que ainda não foram salvos?")) {
      finishEditing();
    }
  };

  const handleReset = () => {
    if (window.confirm("Restaurar o texto do modelo? Os ajustes feitos nesta proposta serão descartados.")) resetContent.mutate();
  };

  const generate = useMutation({
    mutationFn: async (refresh: boolean) => {
      // Trocar os textos descarta ajustes de quem estiver editando: só com a edição aberta, como ao ajustar.
      if (!refresh) return generateProposalDocument(id, false);
      await editLock.acquire(false);
      try {
        return await generateProposalDocument(id, true);
      } finally {
        editLock.release();
        queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
      }
    },
    onSuccess: (updated, refresh) => {
      queryClient.setQueryData(queryKeys.proposalDocument(id), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposal(id) });
      // Só imprime depois de congelar; "atualizar textos" apenas troca o conteúdo da folha.
      if (!refresh) window.setTimeout(() => window.print(), 150);
    },
  });

  const backToProposal = () => navigate(`/propostas/${id}`);
  const canGenerate = !!doc?.isConfigured && !generate.isPending && !editing;
  const canEditContent = !!stored?.canRefresh && !!stored.isConfigured;

  const handleRefresh = () => {
    const warning = stored?.override
      ? "Usar os textos atuais do Modelo da proposta? Os ajustes de cláusulas e textos feitos nesta proposta serão descartados."
      : "Usar os textos atuais do Modelo da proposta nesta proposta?";
    if (window.confirm(warning)) generate.mutate(true);
  };

  const toolbar = (
    <>
      <button type="button" onClick={backToProposal} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Voltar para a proposta
      </button>
      <div className="flex flex-wrap items-center gap-2">
        {admin && (
          <Link to="/admin/modelo-proposta" className={secondaryButton}>
            <Settings2 className="h-4 w-4" />
            Modelo da proposta
          </Link>
        )}
        {canEditContent && !editing && (
          <button
            type="button"
            onClick={startEditing}
            disabled={opening || (lockedByOther && !admin)}
            title={lockedByOther ? `${holder?.userName} está editando esta proposta` : undefined}
            className={secondaryButton}
          >
            {lockedByOther ? <Lock className="h-4 w-4" /> : <PencilLine className="h-4 w-4" />}
            {opening ? "Abrindo..." : lockedByOther ? (admin ? "Assumir edição" : "Em edição") : "Editar textos"}
          </button>
        )}
        {doc?.isFrozen && doc.canRefresh && doc.templateChangedSinceFrozen && !editing && (
          <button
            type="button"
            disabled={!canGenerate || lockedByOther}
            title={lockedByOther ? `${holder?.userName} está editando esta proposta` : "Troca os textos congelados pelos textos atuais do Modelo da proposta"}
            onClick={handleRefresh}
            className={secondaryButton}
          >
            <RefreshCw className="h-4 w-4" />
            Usar textos atuais
          </button>
        )}
        <button type="button" disabled={!canGenerate} onClick={() => generate.mutate(false)} className={primaryButton}>
          <Printer className="h-4 w-4" />
          {generate.isPending ? "Gerando..." : "Gerar PDF"}
        </button>
      </div>
    </>
  );

  const aside =
    stored && draft ? (
      <DocumentContentEditor
        texts={stored.template.texts}
        allowedTokens={stored.allowedTokens}
        deliverables={stored.proposal.deliverables}
        hasOverride={!!stored.override}
        overrideInfo={stored.override}
        draft={draft}
        dirty={isDraftDirty(stored, draft)}
        onChange={setDraft}
        onSave={() => saveContent.mutate(draft)}
        onReset={handleReset}
        onClose={closeEditing}
        saving={saveContent.isPending || resetContent.isPending}
        error={editError || editLock.lostMessage}
        lockLost={!!editLock.lostMessage}
      />
    ) : undefined;

  const notices = doc && !editing && (
    <>
      {lockedByOther && holder && (
        <div className="flex items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 p-4 text-sky-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="text-sm font-semibold">{holder.userName} está editando esta proposta</p>
            <p className="text-xs">
              Os textos só podem ser alterados por uma pessoa de cada vez.{admin ? " Como Admin, você pode assumir a edição." : " Tente de novo quando ela terminar."}
            </p>
          </div>
        </div>
      )}
      {editError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{editError}</p>
      )}
      {!doc.isConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold">Dados da empresa não configurados</p>
            <p className="text-xs">
              {admin ? (
                <>
                  Informe razão social e CNPJ em{" "}
                  <Link to="/admin/modelo-proposta" className="font-semibold underline">
                    Modelo da proposta
                  </Link>{" "}
                  para liberar a geração do PDF.
                </>
              ) : (
                "Peça a um Admin para informar a razão social e o CNPJ em Modelo da proposta. Sem isso, o PDF não é gerado."
              )}
            </p>
          </div>
        </div>
      )}
      {!doc.proposal.isCurrentRevision && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="text-sm">
            Esta revisão foi substituída. O documento sai com a marca "Revisão substituída" em todas as páginas.
          </p>
        </div>
      )}
      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="space-y-1">
          {doc.isFrozen ? (
            <p>
              <span className="font-semibold">Textos congelados</span> em {formatDateTime(doc.frozenAt)}. Mudanças
              no Modelo da proposta não alteram este documento.
              {doc.templateChangedSinceFrozen &&
                (doc.canRefresh
                  ? " O modelo foi alterado depois: use “Usar textos atuais” se quiser aplicar."
                  : " O modelo foi alterado depois; para usar o texto novo, crie uma revisão.")}
            </p>
          ) : (
            <p>
              <span className="font-semibold">Prévia com os textos atuais.</span> Ao gerar o PDF, os textos ficam
              congelados nesta proposta.
            </p>
          )}
          {doc.override && (
            <p>
              <span className="font-semibold">Textos ajustados nesta proposta</span> por {doc.override.updatedByName || "—"} em{" "}
              {formatDateTime(doc.override.updatedAt)}. O modelo da empresa não foi alterado.
            </p>
          )}
          {!doc.canRefresh && (
            <p className="text-xs text-muted-foreground">
              {doc.isShared && doc.proposal.isCurrentRevision && Number(doc.proposal.status) === 1
                ? "O link desta proposta já foi enviado ao cliente: o texto do documento não muda mais. Para alterar, crie uma revisão."
                : "Esta proposta já foi respondida ou substituída: os textos não podem mais ser editados. Para mudar, crie uma revisão."}
            </p>
          )}
          {doc.generatedCount > 0 && (
            <p className="text-xs text-muted-foreground">
              Gerado {doc.generatedCount} {doc.generatedCount === 1 ? "vez" : "vezes"} · última em{" "}
              {formatDateTime(doc.lastGeneratedAt)} por {doc.lastGeneratedBy}.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Na janela de impressão, escolha “Salvar como PDF” e desmarque “Cabeçalhos e rodapés” para um resultado limpo.
          </p>
        </div>
      </div>
      {generate.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {generate.error instanceof Error ? generate.error.message : "Não foi possível gerar o documento."}
        </p>
      )}
    </>
  );

  return (
    <>
      <UnsavedChangesGuard
        when={!!stored && !!draft && isDraftDirty(stored, draft)}
        title="Sair sem salvar os textos?"
        description="Você alterou cláusulas ou textos desta proposta e ainda não salvou. Se sair agora, as alterações serão perdidas."
      />
      <DocumentPage
      doc={doc}
      isLoading={documentQuery.isLoading}
      error={documentQuery.error}
      toolbar={toolbar}
      notices={notices}
      aside={aside}
    />
    </>
  );
};

export default PropostaDocumento;
