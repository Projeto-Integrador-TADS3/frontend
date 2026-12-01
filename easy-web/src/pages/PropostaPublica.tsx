import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle, FileDown, XCircle } from "lucide-react";
import {
  decidePublicProposal,
  getDeliverableLabels,
  PROPOSAL_LANGUAGE_LABELS,
  proposalValue,
  formatCurrency,
  formatDate,
  getProposalStatusClass,
  getProposalStatusLabel,
  getPublicProposal,
  PublicProposalDto,
} from "@/lib/catalog";

/**
 * Página do CLIENTE (sem login), aberta pelo link assinado que o comercial envia.
 * Mostra a proposta com os valores dela e permite aprovar ou reprovar.
 */
const PropostaPublica = () => {
  const { token = "" } = useParams();
  const queryClient = useQueryClient();
  const [decidedBy, setDecidedBy] = useState("");
  const queryKey = ["public-proposal", token];

  const proposalQuery = useQuery({
    queryKey,
    queryFn: () => getPublicProposal(token),
    retry: false,
  });

  const decision = useMutation({
    mutationFn: (action: "approve" | "reject") => decidePublicProposal(token, action, decidedBy),
    onSuccess: (updated: PublicProposalDto) => queryClient.setQueryData(queryKey, updated),
  });

  const proposal = proposalQuery.data;
  const resultLanguageLabel = (
    PROPOSAL_LANGUAGE_LABELS[Number(proposal?.resultLanguage ?? proposal?.language ?? 1)] ?? ""
  ).toLowerCase();

  return (
    <div className="min-h-screen bg-[#F6F7F7] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground">
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="M14 0L28 14L14 28L0 14L14 0Z" className="fill-background" />
            </svg>
          </div>
          <p className="font-heading text-sm font-bold tracking-tight">EASY · Proposta comercial</p>
        </div>

        {proposalQuery.isLoading && (
          <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Carregando proposta...
          </p>
        )}

        {proposalQuery.error && (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <AlertTriangle className="mx-auto mb-3 h-6 w-6 text-amber-600" />
            <p className="text-sm font-semibold">Não foi possível abrir a proposta</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {proposalQuery.error instanceof Error ? proposalQuery.error.message : "Link inválido."}
            </p>
          </div>
        )}

        {proposal && (
          <div className="space-y-5">
            {!proposal.isCurrentRevision && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-sm">
                  Esta revisão foi substituída por uma versão mais recente. Peça o novo link ao seu
                  contato comercial.
                </p>
              </div>
            )}

            <section className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
                    {proposal.displayCode}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Emitida em {formatDate(proposal.createdAt)}
                    {proposal.issuedBy ? ` por ${proposal.issuedBy}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/p/${encodeURIComponent(token)}/documento`}
                    className="inline-flex items-center gap-2 rounded-lg border border-input px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
                  >
                    <FileDown className="h-4 w-4" />
                    Baixar PDF
                  </Link>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getProposalStatusClass(proposal.status)}`}
                  >
                    {getProposalStatusLabel(proposal.status)}
                  </span>
                </div>
              </div>

              <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Cliente</p>
                  <p className="font-medium">{proposal.client.tradeName || proposal.client.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {proposal.client.name} · CNPJ {proposal.client.cnpj}
                  </p>
                  {proposal.client.fullAddress && (
                    <p className="text-xs text-muted-foreground">{proposal.client.fullAddress}</p>
                  )}
                </div>
                {proposal.certificationBodyName && (
                  <div>
                    <p className="text-xs text-muted-foreground">Solicitada via</p>
                    <p className="font-medium">{proposal.certificationBodyName}</p>
                    {proposal.certificationBodyReference && (
                      <p className="text-xs text-muted-foreground">Referência: {proposal.certificationBodyReference}</p>
                    )}
                  </div>
                )}
                {(proposal.deliverables ?? []).length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground">Você recebe</p>
                    <p className="font-medium">{getDeliverableLabels(proposal.deliverables).join(", ")}</p>
                    <p className="text-xs text-muted-foreground">Resultado em {resultLanguageLabel}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground">Idioma da proposta</p>
                  <p className="font-medium">{PROPOSAL_LANGUAGE_LABELS[Number(proposal.language ?? 1)]}</p>
                </div>
                {proposal.client.contact && (
                  <div>
                    <p className="text-xs text-muted-foreground">Contato</p>
                    <p className="font-medium">{proposal.client.contact.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[proposal.client.contact.email, proposal.client.contact.phone].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-4">
              {proposal.items.map((item, index) => (
                <div key={index} className="rounded-xl border border-border bg-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-heading text-base font-semibold">
                        {item.equipmentName} <span className="text-muted-foreground">· {item.equipmentModel}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.manufacturerName} · Tecnologia: {item.technologyName}
                        {item.requirement ? ` · Requisito: ${item.requirement}` : ""}
                      </p>
                    </div>
                    <p className="text-right text-xs text-muted-foreground">
                      {item.equipmentQuantity} equipamento(s) · {item.sampleQuantity} amostra(s)
                    </p>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                          <th className="py-2 pr-4 font-medium">Serviço</th>
                          <th className="py-2 pr-4 font-medium">Prazo</th>
                          <th className="py-2 pr-4 text-right font-medium">Valor unit.</th>
                          <th className="py-2 text-right font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.services.map((service, serviceIndex) => (
                          <tr key={serviceIndex} className="border-b border-border/60 last:border-0">
                            <td className="py-2 pr-4">{service.description}</td>
                            <td className="whitespace-nowrap py-2 pr-4 text-muted-foreground">
                              {service.deadlineDays} dias
                            </td>
                            <td className="whitespace-nowrap py-2 pr-4 text-right tabular-nums">
                              {formatCurrency(service.unitPrice)}
                            </td>
                            <td className="whitespace-nowrap py-2 text-right tabular-nums">
                              {formatCurrency(service.lineTotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-right text-sm font-semibold">
                    Subtotal: {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
            </section>

            <section className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  {(proposal.discountAmount ?? 0) > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Subtotal {formatCurrency(proposal.totalPrice)} · desconto − {formatCurrency(proposal.discountAmount ?? 0)}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">Valor total</p>
                  <p className="font-heading text-2xl font-bold">
                    {formatCurrency(proposalValue(proposal) ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {proposal.totalEquipmentQuantity} equipamento(s) · {proposal.totalSampleQuantity} amostra(s)
                  </p>
                  {proposal.paymentTermsText && (
                    <p className="mt-2 text-sm">
                      <span className="text-muted-foreground">Pagamento: </span>
                      {proposal.paymentTermsText}
                    </p>
                  )}
                </div>
                {proposal.notes && (
                  <p className="max-w-md text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Observações: </span>
                    {proposal.notes}
                  </p>
                )}
              </div>

              {proposal.canDecide ? (
                <div className="mt-6 border-t border-border pt-5">
                  <label htmlFor="decided-by" className="text-sm font-medium">
                    Seu nome
                  </label>
                  <input
                    id="decided-by"
                    value={decidedBy}
                    onChange={(event) => setDecidedBy(event.target.value)}
                    placeholder="Quem está respondendo pela empresa"
                    maxLength={100}
                    className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground sm:max-w-sm"
                  />
                  {decision.error && (
                    <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                      {decision.error instanceof Error ? decision.error.message : "Não foi possível registrar a resposta."}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={decision.isPending || !decidedBy.trim()}
                      onClick={() => decision.mutate("reject")}
                      className="inline-flex items-center gap-2 rounded-lg border border-destructive px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reprovar
                    </button>
                    <button
                      type="button"
                      disabled={decision.isPending || !decidedBy.trim()}
                      onClick={() => decision.mutate("approve")}
                      className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Aprovar proposta
                    </button>
                  </div>
                </div>
              ) : (
                proposal.isCurrentRevision && (
                  <p className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
                    Proposta {getProposalStatusLabel(proposal.status).toLowerCase()}
                    {proposal.approvedAt ? ` em ${formatDate(proposal.approvedAt)}` : ""}. Obrigado!
                  </p>
                )
              )}
              <p className="mt-4 text-xs text-muted-foreground">
                Link válido até {formatDate(proposal.linkExpiresAt)}.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropostaPublica;
