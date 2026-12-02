import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, CheckCircle, FileDown, Lock, Trash2, XCircle } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import InfoRow from "@/components/InfoRow";
import DeliverableChips from "@/components/proposal/DeliverableChips";
import ProposalItemsSnapshot from "@/components/proposal/ProposalItemsSnapshot";
import NatelBadge from "@/components/proposal/NatelBadge";
import { NatelTemplateCard } from "@/components/proposal/NatelPreviewPanel";
import ProposalRevisionDialog from "@/components/proposal/ProposalRevisionDialog";
import ShareLinkButton from "@/components/proposal/ShareLinkButton";
import { ProposalRevisionsPanel, ProposalTimeline } from "@/components/proposal/ProposalSidePanels";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  approveProposal,
  CERTIFICATION_BODY_TYPE_LABELS,
  deleteProposal,
  DISCOUNT_TYPE,
  formatDate,
  formatDateTime,
  getProposal,
  getProposalStageLabel,
  getProposalStatusClass,
  getProposalStatusLabel,
  isLockActive,
  PROPOSAL_LANGUAGE_LABELS,
  PROPOSAL_STAGE_LABELS,
  ProposalDto,
  proposalValue,
  rejectProposal,
  updateProposalStage,
} from "@/lib/catalog";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { canManagePricing, isAdmin } from "@/lib/roles";

interface ProposalDetailViewProps {
  proposalId: string;
  /** Route prefix for this screen, used to open other revisions. */
  basePath: string;
  backTo: string;
}


/** Em execução (3) e Concluída (4) só valem para propostas aprovadas. */
const EXECUTION_STAGES = new Set([3, 4]);

const ProposalDetailView = ({ proposalId, basePath, backTo }: ProposalDetailViewProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { canSeePrices, money } = useCanSeePrices();
  const canManage = canManagePricing(session?.user.role);
  const [errorMessage, setErrorMessage] = useState("");

  const proposalQuery = useQuery({
    queryKey: queryKeys.proposal(proposalId),
    queryFn: () => getProposal(proposalId),
    refetchInterval: LIVE_REFETCH_INTERVAL,
  });
  const proposal = proposalQuery.data;

  const applyUpdate = (updated: ProposalDto) => {
    queryClient.setQueryData(queryKeys.proposal(updated.id), updated);
    queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
    queryClient.invalidateQueries({ queryKey: queryKeys.proposalRevisionsRoot });
    queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(updated.clientId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };

  const onError = (fallback: string) => (error: unknown) =>
    setErrorMessage(error instanceof Error ? error.message : fallback);

  const statusMutation = useMutation({
    mutationFn: (action: "approve" | "reject") =>
      action === "approve"
        ? approveProposal(proposalId)
        : rejectProposal(proposalId),
    onMutate: () => setErrorMessage(""),
    onSuccess: applyUpdate,
    onError: onError("Não foi possível atualizar a proposta."),
  });

  const stageMutation = useMutation({
    mutationFn: (stage: number) => updateProposalStage(proposalId, stage),
    onMutate: () => setErrorMessage(""),
    onSuccess: applyUpdate,
    onError: onError("Não foi possível atualizar o acompanhamento."),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProposal(proposalId),
    onMutate: () => setErrorMessage(""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverviewRoot });
      queryClient.removeQueries({ queryKey: queryKeys.proposal(proposalId) });
      navigate(backTo);
    },
    onError: onError("Não foi possível excluir a proposta."),
  });

  const handleDelete = () => {
    if (!proposal) return;
    const confirmed = window.confirm(
      `Excluir a proposta ${proposal.code}? Todas as revisões deste código serão apagadas.`,
    );
    if (confirmed) deleteMutation.mutate();
  };

  const isCurrent = proposal?.isCurrentRevision ?? false;
  const isPendingDecision = Number(proposal?.status) === 1;
  const isApproved = Number(proposal?.status) === 2;
  const editLock = proposal?.editLock;
  const lockedByOther = isLockActive(editLock) && !editLock?.isMine;
  const lockedTitle = lockedByOther ? `${editLock?.userName} está editando esta proposta` : undefined;
  const totalPrice = money(proposal?.totalPrice);
  const finalPrice = money(proposalValue(proposal));
  const hasDiscount = (proposal?.discountAmount ?? 0) > 0;
  const hasValueSplit = proposal?.internalValue !== undefined && proposal?.subcontractedValue !== undefined;
  const discountLabel =
    Number(proposal?.discountType) === DISCOUNT_TYPE.Percentual
      ? `${String(proposal?.discountValue ?? 0).replace(".", ",")}%`
      : null;
  const body = proposal?.certificationBody;
  const language = Number(proposal?.language ?? 1);
  const resultLanguage = Number(proposal?.resultLanguage ?? language);
  const client = proposal?.client;
  const contact = client?.contact;

  return (
    <AdminLayout title="Detalhes da Proposta">
      <button
        type="button"
        onClick={() => navigate(backTo)}
        className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para propostas
      </button>

      {(errorMessage || proposalQuery.error) && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage ||
            (proposalQuery.error instanceof Error
              ? proposalQuery.error.message
              : "Não foi possível carregar a proposta.")}
        </p>
      )}

      {proposalQuery.isLoading && (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando proposta...
        </p>
      )}

      {proposal && (
        <>
          {!isCurrent && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-800">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Revisão substituída (somente leitura)</p>
                  <p className="text-xs">
                    Substituída em {formatDateTime(proposal.supersededAt)}. Ações só podem ser feitas
                    na revisão atual.
                  </p>
                </div>
              </div>
              {proposal.supersededByProposalId && (
                <Link
                  to={`${basePath}/${proposal.supersededByProposalId}`}
                  className="text-xs font-semibold underline"
                >
                  Ver revisão seguinte
                </Link>
              )}
            </div>
          )}

          {lockedByOther && editLock && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 p-4 text-sky-900">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-sm font-semibold">
                  {editLock.userName} está editando esta proposta
                </p>
                <p className="text-xs">
                  Desde {formatDateTime(editLock.acquiredAt)}. Revisão, aprovação, etapa e exclusão
                  ficam bloqueadas até a edição terminar.
                </p>
              </div>
            </div>
          )}

          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold tracking-tight">
                {proposal.displayCode || proposal.code}
                {proposal.natel?.hasSeal && <NatelBadge classification={proposal.natel.classification} />}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Emitida em {formatDate(proposal.createdAt)} - Responsável:{" "}
                {proposal.userName || "-"}
              </p>
              {proposal.revisionReason && (
                <p className="mt-1 text-sm">
                  <span className="text-muted-foreground">Motivo da revisão: </span>
                  {proposal.revisionReason}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {canManage && (
                <Link
                  to={`/propostas/${proposal.id}/documento`}
                  className="inline-flex items-center gap-2 rounded-lg border border-input px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
                >
                  <FileDown className="h-4 w-4" />
                  Gerar proposta
                </Link>
              )}
              {canManage && isCurrent && Number(proposal.status) === 1 && (
                <ShareLinkButton proposalId={proposal.id} />
              )}
              {canManage && isCurrent && !isApproved && (
                <ProposalRevisionDialog
                  proposal={proposal}
                  canTakeOver={isAdmin(session?.user.role)}
                  onBlocked={setErrorMessage}
                  onCreated={(revision) => navigate(`${basePath}/${revision.id}`)}
                />
              )}
              {canManage && (
                <button
                  type="button"
                  disabled={deleteMutation.isPending || lockedByOther}
                  title={lockedTitle}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-2 rounded-lg border border-destructive px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleteMutation.isPending ? "Excluindo..." : "Excluir"}
                </button>
              )}
            </div>
          </div>

          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
              <div>
                <p className="text-sm font-semibold">
                  Status:{" "}
                  <span
                    className={`ml-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getProposalStatusClass(
                      proposal.status,
                    )}`}
                  >
                    {getProposalStatusLabel(proposal.status)}
                  </span>
                </p>
                {proposal.decidedAt && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {Number(proposal.status) === 2 ? "Aprovada" : "Respondida"} em{" "}
                    {formatDateTime(proposal.decidedAt)}
                  </p>
                )}
                {proposal.expectedDeliveryAt && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Entrega prevista: {formatDate(proposal.expectedDeliveryAt)} (maior prazo:{" "}
                    {proposal.maxDeadlineDays} dias)
                  </p>
                )}
              </div>
              {/* Aprovar/reprovar é decisão comercial e definitiva; o engenheiro só acompanha a etapa. */}
              {canManage && isCurrent && isPendingDecision && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={statusMutation.isPending || lockedByOther}
                    title={lockedTitle}
                    onClick={() => statusMutation.mutate("reject")}
                    className="inline-flex items-center gap-2 rounded-lg border border-destructive px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reprovar
                  </button>
                  <button
                    type="button"
                    disabled={statusMutation.isPending || lockedByOther}
                    title={lockedTitle}
                    onClick={() => statusMutation.mutate("approve")}
                    className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Aprovar
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
              <div>
                <p className="text-sm font-semibold">Acompanhamento</p>
                <p className="text-xs text-muted-foreground">
                  Etapa atual: {getProposalStageLabel(proposal.stage)}
                </p>
              </div>
              {isCurrent && (
                <select
                  value={Number(proposal.stage)}
                  disabled={stageMutation.isPending || lockedByOther}
                  title={lockedTitle}
                  onChange={(event) => stageMutation.mutate(Number(event.target.value))}
                  className="rounded-lg border border-input bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {Object.entries(PROPOSAL_STAGE_LABELS).map(([value, label]) => {
                    const needsApproval = EXECUTION_STAGES.has(Number(value)) && !isApproved;
                    return (
                      <option key={value} value={value} disabled={needsApproval}>
                        {needsApproval ? `${label} (só após aprovação)` : label}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-6 xl:flex-row">
            <div className="w-full space-y-5 xl:w-80">
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-semibold">Cliente</h2>
                  <Link
                    to={`/admin/clientes/${proposal.clientId}`}
                    className="text-xs font-medium text-muted-foreground underline hover:text-foreground"
                  >
                    Ver cliente
                  </Link>
                </div>
                <dl className="space-y-3">
                  <InfoRow label="Razão social" value={client?.name} />
                  {client?.tradeName && <InfoRow label="Nome fantasia" value={client.tradeName} />}
                  <InfoRow label="CNPJ" value={client?.cnpj} />
                  {(client?.stateRegistration || client?.municipalRegistration) && (
                    <InfoRow
                      label="IE / IM"
                      value={[client?.stateRegistration, client?.municipalRegistration]
                        .filter(Boolean)
                        .join(" / ")}
                    />
                  )}
                  <InfoRow label="E-mail" value={client?.email} />
                  <InfoRow label="Telefone" value={client?.phone} />
                  <InfoRow label="Endereço" value={client?.fullAddress} />
                </dl>
                {client?.clientVersion ? (
                  <p className="mt-3 text-[11px] text-muted-foreground">
                    Dados congelados do cadastro v{client.clientVersion}
                  </p>
                ) : null}
                {contact && (
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Contato
                    </p>
                    <p className="text-sm font-semibold">
                      {contact.name}
                      {contact.role ? (
                        <span className="font-normal text-muted-foreground"> · {contact.role}</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[contact.email, contact.phone].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-foreground p-6 text-background">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs opacity-80">Equipamentos</p>
                    <p className="font-heading text-2xl font-bold">
                      {proposal.totalEquipmentQuantity}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs opacity-80">Amostras</p>
                    <p className="font-heading text-2xl font-bold">{proposal.totalSampleQuantity}</p>
                  </div>
                </div>
                {canSeePrices && finalPrice && (
                  <div className="mt-4 space-y-1.5 border-t border-background/20 pt-4 text-sm">
                    {hasValueSplit && (
                      <>
                        <p className="flex justify-between opacity-80">
                          <span>Interno</span>
                          <span>{money(proposal.internalValue)}</span>
                        </p>
                        <p className="flex justify-between opacity-80">
                          <span>Subcontratado</span>
                          <span>{money(proposal.subcontractedValue)}</span>
                        </p>
                      </>
                    )}
                    {hasDiscount && (
                      <>
                        <p className="flex justify-between opacity-80">
                          <span>Subtotal</span>
                          <span>{totalPrice}</span>
                        </p>
                        <p className="flex justify-between opacity-80">
                          <span>Desconto{discountLabel ? ` (${discountLabel})` : ""}</span>
                          <span>− {money(proposal.discountAmount)}</span>
                        </p>
                      </>
                    )}
                    <p className="pt-2 text-xs font-medium opacity-80">
                      {hasDiscount ? "Valor final" : "Total da Proposta"}
                    </p>
                    <p className="font-heading text-3xl font-bold">{finalPrice}</p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="mb-4 font-heading text-base font-semibold">Solicitação e entrega</h2>
                <dl className="space-y-3">
                  <InfoRow label="Laboratório" value={proposal.laboratoryName || "—"} />
                  <InfoRow
                    label="Solicitada em"
                    value={
                      proposal.requestedAt
                        ? `${formatDate(`${proposal.requestedAt}T12:00:00`)}${
                            proposal.responseDays != null
                              ? proposal.responseDays === 0
                                ? " · respondida no mesmo dia"
                                : ` · respondida em ${proposal.responseDays} ${proposal.responseDays === 1 ? "dia" : "dias"}`
                              : ""
                          }`
                        : null
                    }
                  />
                  {body && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Organismo certificador</dt>
                      <dd className="text-sm font-medium">
                        {body.name}
                        <span className="font-normal text-muted-foreground"> · {CERTIFICATION_BODY_TYPE_LABELS[body.type] ?? "Outro"}</span>
                      </dd>
                      {body.reference && <dd className="text-xs text-muted-foreground">Referência: {body.reference}</dd>}
                      {(body.contactName || body.contactEmail || body.contactPhone) && (
                        <dd className="text-xs text-muted-foreground">
                          {[body.contactName, body.contactEmail, body.contactPhone].filter(Boolean).join(" · ")}
                        </dd>
                      )}
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-muted-foreground">Entregáveis</dt>
                    <dd className="mt-1">
                      {(proposal.deliverables ?? []).length === 0 ? (
                        <span className="text-sm font-medium">—</span>
                      ) : (
                        <DeliverableChips deliverables={proposal.deliverables} size="full" />
                      )}
                    </dd>
                  </div>
                  <InfoRow
                    label="Idioma"
                    value={
                      resultLanguage === language
                        ? PROPOSAL_LANGUAGE_LABELS[language]
                        : `Proposta em ${PROPOSAL_LANGUAGE_LABELS[language]?.toLowerCase()}, resultado em ${PROPOSAL_LANGUAGE_LABELS[resultLanguage]?.toLowerCase()}`
                    }
                  />
                </dl>
              </div>

              {canSeePrices && proposal.paymentTermsText !== undefined && (
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-4 font-heading text-base font-semibold">Condições comerciais</h2>
                  <dl className="space-y-3">
                    <InfoRow label="Forma de pagamento" value={proposal.paymentTermsText || "A combinar"} />
                    <InfoRow
                      label="Desconto"
                      value={
                        hasDiscount
                          ? `${discountLabel ? `${discountLabel} · ` : ""}− ${money(proposal.discountAmount)}`
                          : "Sem desconto"
                      }
                    />
                  </dl>
                </div>
              )}

              {proposal.notes && (
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-2 font-heading text-base font-semibold">Observações</h2>
                  <p className="whitespace-pre-wrap text-sm">{proposal.notes}</p>
                </div>
              )}

              <ProposalRevisionsPanel proposalId={proposal.id} basePath={basePath} />
              <ProposalTimeline events={proposal.events} />
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              {proposal.natel?.hasSeal && (
                <NatelTemplateCard natel={proposal.natel} classification={proposal.natel.classification} />
              )}
              <ProposalItemsSnapshot items={proposal.items} />
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
};

export default ProposalDetailView;
