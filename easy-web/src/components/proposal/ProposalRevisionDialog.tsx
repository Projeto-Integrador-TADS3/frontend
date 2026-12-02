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
import { CommercialFields, DeliveryFields, RequestFields } from "@/components/proposal/ProposalDetailsForm";
import { useAuth } from "@/contexts/AuthContext";
import { useProposalEditLock } from "@/hooks/use-proposal-edit-lock";
import {
  createProposalRevision,
  getCertificationBodies,
  getClient,
  getEquipments,
  getLaboratories,
  getServices,
  getUsers,
  isLockActive,
  ProposalDto,
} from "@/lib/catalog";
import {
  DraftProposalItem,
  draftItemsFromProposal,
  draftItemsToPayload,
  draftTotal,
  validateDraftItems,
} from "@/lib/proposal-draft";
import {
  createDetailsDraft,
  detailsDraftFromProposal,
  detailsDraftToPayload,
  validateDetailsDraft,
  type ProposalDetailsDraft,
} from "@/lib/proposal-details-draft";
import { queryKeys } from "@/lib/query-keys";
import { isAdmin as isAdminRole } from "@/lib/roles";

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
  const [errorMessage, setErrorMessage] = useState("");
  const patchDetails = (patch: Partial<ProposalDetailsDraft>) => setDetails((current) => ({ ...current, ...patch }));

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
      setErrorMessage("");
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

  const mutation = useMutation({
    mutationFn: () =>
      createProposalRevision(proposal.id, {
        clientId: proposal.clientId,
        contactId: contactId || undefined,
        notes: notes.trim() || undefined,
        revisionReason: revisionReason.trim(),
        items: draftItemsToPayload(items),
        ...detailsDraftToPayload(details, { isAdmin }),
      }),
    onSuccess: (revision) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRevisionsRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(proposal.clientId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      editLock.forget();
      setOpen(false);
      onCreated(revision);
    },
    onError: (error) =>
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível criar a revisão.",
      ),
  });

  const handleSubmit = () => {
    setErrorMessage("");
    if (!revisionReason.trim()) {
      setErrorMessage("Informe o motivo da revisão.");
      return;
    }
    const validation =
      validateDraftItems(items) ??
      validateDetailsDraft(details, {
        total,
        activeLaboratories: laboratories.length,
        clientDefaultTerms: clientQuery.data?.defaultPaymentTerms,
        allowEmptyRequestedAt: !proposal.requestedAt,
      });
    if (validation) {
      setErrorMessage(validation);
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
        className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        {lockedByOther ? <Lock className="h-4 w-4" /> : <GitBranchPlus className="h-4 w-4" />}
        {triggerLabel}
      </button>
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova revisão de {proposal.displayCode || proposal.code}</DialogTitle>
            <DialogDescription>
              A revisão atual será congelada e marcada como substituída. A nova revisão nasce
              Emitida / Em análise.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Motivo da revisão</label>
              <textarea
                rows={2}
                value={revisionReason}
                onChange={(event) => setRevisionReason(event.target.value)}
                placeholder="Ex.: cliente pediu inclusão de mais 20 equipamentos"
                className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Contato</label>
                <select
                  value={contactId}
                  onChange={(event) => setContactId(event.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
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
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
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
                <ProposalItemsBuilder
                  items={items}
                  onChange={setItems}
                  equipments={equipmentsQuery.data ?? []}
                  services={servicesQuery.data ?? []}
                  disabled={mutation.isPending}
                />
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

            {lockLost && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {editLock.lostMessage} Esta revisão não pode mais ser salva.
              </p>
            )}

            {errorMessage && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {errorMessage}
              </p>
            )}
          </div>

          <DialogFooter className="mt-4">
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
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
