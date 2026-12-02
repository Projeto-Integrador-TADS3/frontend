import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GitBranchPlus, Lock, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ProposalItemsBuilder from "@/components/ProposalItemsBuilder";
import DocumentTextsSection, { DOCUMENT_TEXTS_SECTION_ID } from "@/components/proposal/DocumentTextsSection";
import { focusField, showApiErrorToast, showIssuesToast, showSuccessToast } from "@/components/proposal/form-toasts";
import { CommercialFields, DeliveryFields, RequestFields } from "@/components/proposal/ProposalDetailsForm";
import { useAuth } from "@/contexts/AuthContext";
import { useDocumentTextsDraft } from "@/hooks/use-document-texts-draft";
import { useProposalEditLock } from "@/hooks/use-proposal-edit-lock";
import {
  createProposalRevision,
  getCertificationBodies,
  getClient,
  getEquipments,
  getLaboratories,
  getProposalDocument,
  getProposalDocumentModel,
  getServices,
  getUsers,
  isLockActive,
  PROPOSAL_LANGUAGE_LABELS,
  ProposalDto,
} from "@/lib/catalog";
import {
  DraftProposalItem,
  draftItemsFromProposal,
  draftItemsToPayload,
  draftTotal,
  listDraftItemIssues,
} from "@/lib/proposal-draft";
import {
  createDetailsDraft,
  detailsDraftFromProposal,
  detailsDraftToPayload,
  listDetailsIssues,
  type ProposalDetailsDraft,
} from "@/lib/proposal-details-draft";
import { draftFromDocument, draftFromTexts, draftToRequest, listDraftIssues, textsForLanguage } from "@/lib/proposal-document";
import { detailsIssueTarget, firstIssueTarget, toIssues } from "@/lib/proposal-form-feedback";
import { queryKeys } from "@/lib/query-keys";
import { isAdmin as isAdminRole } from "@/lib/roles";

const REASON_FIELD_ID = "revisionReason";
const ITEMS_SECTION_ID = "revision-items";

const DialogSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
    {children}
  </section>
);

interface ProposalRevisionDialogProps {
  proposal: ProposalDto;
  onCreated: (revision: ProposalDto) => void;
  /** Só Admin pode assumir a edição de outra pessoa. */
  canTakeOver: boolean;
  onBlocked: (message: string) => void;
}

const ProposalRevisionDialog = ({
  proposal,
  onCreated,
  canTakeOver,
  onBlocked,
}: ProposalRevisionDialogProps) => {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const isAdmin = isAdminRole(session?.user.role);
  const editLock = useProposalEditLock(proposal.id);
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [items, setItems] = useState<DraftProposalItem[]>([]);
  const [contactId, setContactId] = useState("");
  const [notes, setNotes] = useState("");
  const [revisionReason, setRevisionReason] = useState("");
  const [details, setDetails] = useState<ProposalDetailsDraft>(() => createDetailsDraft());
  const [documentsOpen, setDocumentsOpen] = useState(false);

  const equipmentsQuery = useQuery({
    queryKey: queryKeys.catalog.equipments,
    queryFn: () => getEquipments({ includeInactive: true }),
    enabled: open,
  });
  const servicesQuery = useQuery({
    queryKey: queryKeys.catalog.services,
    queryFn: () => getServices(),
    enabled: open,
  });
  const clientQuery = useQuery({
    queryKey: queryKeys.client(proposal.clientId),
    queryFn: () => getClient(proposal.clientId),
    enabled: open,
  });
  // Inclui inativos para manter o laboratório/organismo atual da proposta visível.
  const laboratoriesQuery = useQuery({
    queryKey: queryKeys.catalog.laboratoriesAll,
    queryFn: () => getLaboratories(true),
    enabled: open,
  });
  const bodiesQuery = useQuery({
    queryKey: queryKeys.catalog.certificationBodiesAll,
    queryFn: () => getCertificationBodies(true),
    enabled: open,
  });
  const usersQuery = useQuery({ queryKey: queryKeys.users, queryFn: getUsers, enabled: open && isAdmin });

  // Textos e cláusulas do documento: o que a revisão vai herdar (ajuste da revisão atual) e o modelo da empresa.
  const documentQuery = useQuery({
    queryKey: queryKeys.proposalDocument(proposal.id),
    queryFn: () => getProposalDocument(proposal.id),
    enabled: open,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const modelQuery = useQuery({
    queryKey: queryKeys.proposalDocumentModel,
    queryFn: getProposalDocumentModel,
    enabled: open,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const currentDocument = documentQuery.data;
  const model = modelQuery.data;
  const originalLanguage = Number(proposal.language);
  const sameLanguage = details.language === originalLanguage;

  // No mesmo idioma vale o texto da revisão atual (congelado, se houver); em outro idioma, o modelo da empresa.
  const baselineTexts = useMemo(
    () =>
      sameLanguage
        ? currentDocument?.template.texts
        : model
          ? textsForLanguage(model.texts, details.language)
          : undefined,
    [sameLanguage, currentDocument, model, details.language],
  );
  const initialDocumentDraft = useMemo(
    () =>
      !baselineTexts
        ? undefined
        : sameLanguage && currentDocument
          ? draftFromDocument(currentDocument)
          : draftFromTexts(baselineTexts),
    [baselineTexts, sameLanguage, currentDocument],
  );
  const documentTexts = useDocumentTextsDraft(details.language, initialDocumentDraft);

  const patchDetails = (patch: Partial<ProposalDetailsDraft>) => {
    const changesLanguage = patch.language !== undefined && patch.language !== details.language;
    if (
      changesLanguage &&
      documentTexts.dirty &&
      !window.confirm(
        "Trocar o idioma da proposta descarta os ajustes que você fez nos textos e cláusulas do documento, porque eles valem para um idioma só. Continuar?",
      )
    ) {
      return;
    }
    setDetails((current) => ({ ...current, ...patch }));
  };

  const laboratories = useMemo(
    () => (laboratoriesQuery.data ?? []).filter((lab) => lab.isActive || lab.id === details.laboratoryId),
    [laboratoriesQuery.data, details.laboratoryId],
  );
  const certificationBodies = useMemo(
    () => (bodiesQuery.data ?? []).filter((body) => body.isActive || body.id === details.certificationBodyId),
    [bodiesQuery.data, details.certificationBodyId],
  );

  const holder = proposal.editLock;
  const lockedByOther = isLockActive(holder) && !holder?.isMine;

  // Prefill only when opening, so background refetches don't wipe what the user typed.
  const startEditing = async () => {
    const force = lockedByOther && canTakeOver;
    if (
      force &&
      !window.confirm(
        `${holder?.userName} está editando esta proposta. Assumir a edição? As alterações que essa pessoa ainda não salvou serão perdidas.`,
      )
    ) {
      return;
    }

    setOpening(true);
    try {
      await editLock.acquire(force);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposal(proposal.id) });
      setItems(draftItemsFromProposal(proposal));
      setContactId(proposal.client?.contact?.id ?? "");
      setNotes(proposal.notes ?? "");
      setDetails(detailsDraftFromProposal(proposal));
      setRevisionReason("");
      documentTexts.reset();
      setDocumentsOpen(false);
      setOpen(true);
    } catch (error) {
      onBlocked(error instanceof Error ? error.message : "Não foi possível abrir a edição.");
      queryClient.invalidateQueries({ queryKey: queryKeys.proposal(proposal.id) });
    } finally {
      setOpening(false);
    }
  };

  const close = () => {
    editLock.release();
    setOpen(false);
  };

  // Só envia o ajuste dos textos se a pessoa mudou algo: sem ele, a revisão herda o da revisão atual.
  const documentOverride =
    documentTexts.draft && baselineTexts && initialDocumentDraft
      ? draftToRequest(documentTexts.draft, baselineTexts, initialDocumentDraft)
      : undefined;

  const mutation = useMutation({
    mutationFn: () =>
      createProposalRevision(proposal.id, {
        clientId: proposal.clientId,
        contactId: contactId || undefined,
        notes: notes.trim() || undefined,
        revisionReason: revisionReason.trim(),
        items: draftItemsToPayload(items),
        ...detailsDraftToPayload(details, { isAdmin }),
        documentOverride,
      }),
    onSuccess: (revision) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRevisionsRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(proposal.clientId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentRoot });
      editLock.forget();
      setOpen(false);
      showSuccessToast("Revisão criada", revision.displayCode || revision.code);
      onCreated(revision);
    },
    onError: (error) => showApiErrorToast(error, "Não foi possível criar a revisão."),
  });

  const handleSubmit = () => {
    const documentIssues =
      documentTexts.dirty && documentTexts.draft && model ? listDraftIssues(documentTexts.draft, model.allowedTokens) : [];
    const issues = [
      ...toIssues(revisionReason.trim() ? [] : ["Informe o motivo da revisão."], REASON_FIELD_ID),
      ...toIssues(listDraftItemIssues(items), ITEMS_SECTION_ID),
      ...toIssues(
        listDetailsIssues(details, {
          total,
          activeLaboratories: laboratories.length,
          clientDefaultTerms: clientQuery.data?.defaultPaymentTerms,
          allowEmptyRequestedAt: !proposal.requestedAt,
        }),
        detailsIssueTarget,
      ),
      ...toIssues(documentIssues, DOCUMENT_TEXTS_SECTION_ID),
    ];
    if (issues.length > 0) {
      showIssuesToast("Confira antes de criar a revisão", issues.map((issue) => issue.message));
      const target = firstIssueTarget(issues);
      if (target === DOCUMENT_TEXTS_SECTION_ID) setDocumentsOpen(true);
      window.requestAnimationFrame(() => focusField(target));
      return;
    }
    mutation.mutate();
  };

  const isLoading = equipmentsQuery.isLoading || servicesQuery.isLoading;
  const contacts = clientQuery.data?.contacts ?? [];
  const serviceById = new Map((servicesQuery.data ?? []).map((service) => [service.id, service]));
  const total = draftTotal(items, serviceById);

  const lockLost = !!editLock.lostMessage;
  const triggerLabel = opening
    ? "Abrindo..."
    : lockedByOther
      ? canTakeOver
        ? "Assumir edição"
        : "Em edição"
      : "Nova revisão";

  return (
    <>
      <button
        type="button"
        disabled={opening || (lockedByOther && !canTakeOver)}
        title={lockedByOther ? `${holder?.userName} está editando esta proposta` : undefined}
        onClick={startEditing}
        className="inline-flex items-center gap-2 rounded-lg border border-input px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        {lockedByOther ? <Lock className="h-4 w-4" /> : <GitBranchPlus className="h-4 w-4" />}
        {triggerLabel}
      </button>
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent
          className="max-h-[90vh] max-w-4xl overflow-y-auto"
          // Clicar no aviso (toast) não pode contar como clique fora e fechar a janela.
          onInteractOutside={(event) => {
            if ((event.target as HTMLElement | null)?.closest?.("[data-sonner-toaster]")) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Nova revisão de {proposal.displayCode || proposal.code}</DialogTitle>
            <DialogDescription>
              A revisão atual será congelada e marcada como substituída. A nova revisão nasce
              Emitida / Em análise.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div>
              <label htmlFor={REASON_FIELD_ID} className="mb-1.5 block text-sm font-medium">Motivo da revisão</label>
              <textarea
                id={REASON_FIELD_ID}
                rows={2}
                value={revisionReason}
                onChange={(event) => setRevisionReason(event.target.value)}
                placeholder="Ex.: cliente pediu inclusão de mais 20 equipamentos"
                className="w-full resize-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Contato</label>
                <select
                  value={contactId}
                  onChange={(event) => setContactId(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                >
                  <option value="">Contato principal (padrão)</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name}
                      {contact.role ? ` - ${contact.role}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Observações</label>
                <input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                />
              </div>
            </div>

            <DialogSection title="Solicitação">
              <RequestFields
                draft={details}
                onChange={patchDetails}
                laboratories={laboratories}
                certificationBodies={certificationBodies}
                disabled={mutation.isPending}
              />
            </DialogSection>

            <DialogSection title="Itens">
              {isLoading ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Carregando catálogo...</p>
              ) : (
                <div id={ITEMS_SECTION_ID} className="scroll-mt-4">
                  <ProposalItemsBuilder
                    items={items}
                    onChange={setItems}
                    equipments={equipmentsQuery.data ?? []}
                    services={servicesQuery.data ?? []}
                    disabled={mutation.isPending}
                  />
                </div>
              )}
            </DialogSection>

            <DialogSection title="Entrega">
              <DeliveryFields
                key={open ? proposal.id : "closed"}
                draft={details}
                onChange={patchDetails}
                disabled={mutation.isPending}
                automaticSeal={items.some((item) =>
                  item.serviceIds.some((id) => (servicesQuery.data ?? []).some((service) => service.id === id && service.isAccredited)),
                )}
              />
            </DialogSection>

            <DialogSection title="Condições comerciais">
              <CommercialFields
                draft={details}
                onChange={patchDetails}
                total={total}
                clientId={proposal.clientId}
                clientDefaultTerms={clientQuery.data?.defaultPaymentTerms}
                isAdmin={isAdmin}
                users={usersQuery.data ?? []}
                currentUserId={session?.user.id}
                currentUserName={session?.user.name}
                disabled={mutation.isPending}
              />
            </DialogSection>

            <DocumentTextsSection
              open={documentsOpen}
              onOpenChange={setDocumentsOpen}
              loading={documentQuery.isLoading || modelQuery.isLoading}
              error={
                (sameLanguage ? documentQuery.error : modelQuery.error) instanceof Error
                  ? ((sameLanguage ? documentQuery.error : modelQuery.error) as Error).message
                  : undefined
              }
              notConfigured={!!model && !model.isConfigured}
              texts={baselineTexts}
              allowedTokens={model?.allowedTokens ?? currentDocument?.allowedTokens ?? []}
              deliverables={details.deliverables}
              draft={documentTexts.draft}
              onChange={documentTexts.setDraft}
              onRestoreModel={() => baselineTexts && documentTexts.setDraft(draftFromTexts(baselineTexts))}
              disabled={mutation.isPending}
              hint={
                sameLanguage
                  ? `Textos em ${PROPOSAL_LANGUAGE_LABELS[details.language] ?? "Português"}. Já vêm os ajustes da revisão atual, que a nova revisão herda; mude só o que precisar.`
                  : `Textos em ${PROPOSAL_LANGUAGE_LABELS[details.language] ?? "Português"}, do modelo da empresa: ao trocar o idioma, a revisão não herda os ajustes da atual.`
              }
            />

            {lockLost && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {editLock.lostMessage} Esta revisão não pode mais ser salva.
              </p>
            )}

          </div>

          <DialogFooter className="mt-4">
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-input px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={mutation.isPending || isLoading || lockLost}
              onClick={handleSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              {mutation.isPending ? "Criando revisão..." : "Criar revisão"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProposalRevisionDialog;
