import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ListFilter, Pencil } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import InfoRow from "@/components/InfoRow";
import AuditHistoryLink from "@/components/AuditHistoryLink";
import ClientFormDialog from "@/components/client/ClientFormDialog";
import ClientProposalsChart from "@/components/client/ClientProposalsChart";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  AUDIT_ENTITIES,
  ClientDto,
  formatDate,
  getClientOverview,
  getProposalStageLabel,
  getProposalStatusClass,
  getProposalStatusLabel,
  VERSIONED_ENTITIES,
  proposalValue,
} from "@/lib/catalog";
import { proposalListHref } from "@/lib/proposal-filters";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { canManagePricing } from "@/lib/roles";


const ClienteDetalhes = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { canSeePrices, money } = useCanSeePrices();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const overviewQuery = useQuery({
    queryKey: queryKeys.clientOverview(id),
    queryFn: () => getClientOverview(id),
    enabled: Boolean(id),
    refetchInterval: LIVE_REFETCH_INTERVAL,
  });

  const overview = overviewQuery.data;
  const client = overview?.client;
  const stats = overview?.stats;
  const proposals = overview?.proposals ?? [];

  const handleSaved = (saved: ClientDto) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(saved.id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.clients });
  };

  const statCards = stats
    ? [
        { label: "Propostas", value: stats.totalProposals },
        { label: "Emitidas", value: stats.issued },
        { label: "Aprovadas", value: stats.approved },
        { label: "Reprovadas", value: stats.rejected },
        { label: "Em análise", value: stats.inAnalysis },
        { label: "Aguardando cliente", value: stats.awaitingClient },
        { label: "Em execução", value: stats.inExecution },
        { label: "Concluídas", value: stats.completed },
      ]
    : [];
  const approvedValue = money(stats?.approvedValue);

  return (
    <AdminLayout title="Cliente">
      <button
        type="button"
        onClick={() => navigate("/admin/clientes")}
        className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para clientes
      </button>

      {overviewQuery.error && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {overviewQuery.error instanceof Error
            ? overviewQuery.error.message
            : "Não foi possível carregar o cliente."}
        </p>
      )}

      {overviewQuery.isLoading && (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando cliente...
        </p>
      )}

      {client && stats && (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight">
                {client.tradeName || client.name}
                {client.version ? (
                  <span className="ml-2 rounded-full border border-border px-2 py-0.5 align-middle text-xs font-semibold text-muted-foreground">
                    v{client.version}
                  </span>
                ) : null}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {client.tradeName ? `${client.name} · ` : ""}CNPJ {client.cnpj}
                {stats.lastProposalAt ? ` · Última proposta em ${formatDate(stats.lastProposalAt)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <VersionHistoryDialog
                entityName={VERSIONED_ENTITIES.Client}
                entityId={client.id}
                title={client.name}
              />
              <AuditHistoryLink entityName={AUDIT_ENTITIES.Client} entityId={client.id} />
              {canManagePricing(session?.user.role) && (
                <button
                  type="button"
                  onClick={() => setIsFormOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </button>
              )}
              {canManagePricing(session?.user.role) && (
                <button
                  type="button"
                  onClick={() => navigate("/propostas")}
                  className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Nova Proposta
                </button>
              )}
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {statCards.map((card) => (
              <div key={card.label} className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] text-muted-foreground">{card.label}</p>
                <p className="mt-1 font-heading text-2xl font-bold">{card.value}</p>
              </div>
            ))}
          </div>
          {canSeePrices && approvedValue && (
            <div className="mb-6 rounded-xl bg-foreground p-5 text-background">
              <p className="text-xs opacity-80">Valor aprovado</p>
              <p className="mt-1 font-heading text-2xl font-bold">{approvedValue}</p>
            </div>
          )}

          <div className="flex flex-col gap-6 xl:flex-row">
            <div className="w-full space-y-5 xl:w-96">
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="mb-4 font-heading text-base font-semibold">Dados cadastrais</h2>
                <dl className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <InfoRow label="Razão social" value={client.name} />
                  </div>
                  <InfoRow label="Nome fantasia" value={client.tradeName} />
                  <InfoRow label="CNPJ" value={client.cnpj} />
                  <InfoRow label="Inscrição estadual" value={client.stateRegistration} />
                  <InfoRow label="Inscrição municipal" value={client.municipalRegistration} />
                  <InfoRow label="E-mail" value={client.email} />
                  <InfoRow label="Telefone" value={client.phone} />
                  <InfoRow label="Site" value={client.website} />
                  <InfoRow label="Segmento" value={client.segment} />
                  {canSeePrices && (
                    <InfoRow label="Condição de pagamento" value={client.defaultPaymentTerms || "Não definida"} />
                  )}
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="mb-4 font-heading text-base font-semibold">Endereço</h2>
                <dl className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <InfoRow label="Endereço completo" value={client.fullAddress || client.address} />
                  </div>
                  <InfoRow label="CEP" value={client.zipCode} />
                  <InfoRow label="Bairro" value={client.district} />
                  <InfoRow label="Cidade" value={client.city} />
                  <InfoRow label="UF" value={client.state} />
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="mb-4 font-heading text-base font-semibold">Contatos</h2>
                {client.contacts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum contato cadastrado.</p>
                ) : (
                  <ul className="space-y-3">
                    {client.contacts.map((contact, index) => (
                      <li key={contact.id} className="rounded-lg border border-border p-3">
                        <p className="text-sm font-semibold">
                          {contact.name}
                          {index === 0 && (
                            <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold">
                              Principal
                            </span>
                          )}
                        </p>
                        {contact.role && <p className="text-xs text-muted-foreground">{contact.role}</p>}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[contact.email, contact.phone].filter(Boolean).join(" · ") || "-"}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {client.notes && (
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-2 font-heading text-base font-semibold">Observações</h2>
                  <p className="whitespace-pre-wrap text-sm">{client.notes}</p>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-5">
              <ClientProposalsChart clientId={client.id} />
              <div className="rounded-xl border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
                  <div>
                    <h2 className="font-heading text-base font-semibold">Propostas</h2>
                    <span className="text-xs text-muted-foreground">Atualiza em tempo real</span>
                  </div>
                  <Link
                    to={proposalListHref({ clientId: client.id })}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
                  >
                    <ListFilter className="h-3.5 w-3.5" />
                    Ver todas as propostas
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="px-6 py-3">Proposta</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Etapa</th>
                        <th className="px-6 py-3">Emissão</th>
                        <th className="px-6 py-3">Itens</th>
                        <th className="px-6 py-3">Equip. / Amostras</th>
                        {canSeePrices && <th className="px-6 py-3 text-right">Valor</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {proposals.length === 0 && (
                        <tr>
                          <td className="px-6 py-8 text-center text-muted-foreground" colSpan={canSeePrices ? 7 : 6}>
                            Nenhuma proposta para este cliente.
                          </td>
                        </tr>
                      )}
                      {proposals.map((proposal) => (
                        <tr key={proposal.id} className="border-b border-border last:border-0 hover:bg-accent/30">
                          <td className="px-6 py-3">
                            <Link
                              to={`/admin/propostas/${proposal.id}`}
                              className="font-mono text-xs font-semibold underline-offset-2 hover:underline"
                            >
                              {proposal.displayCode || proposal.code}
                            </Link>
                          </td>
                          <td className="px-6 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getProposalStatusClass(
                                proposal.status,
                              )}`}
                            >
                              {getProposalStatusLabel(proposal.status)}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-muted-foreground">
                            {getProposalStageLabel(proposal.stage)}
                          </td>
                          <td className="px-6 py-3 text-muted-foreground">{formatDate(proposal.createdAt)}</td>
                          <td className="px-6 py-3 text-muted-foreground">{proposal.itemsCount}</td>
                          <td className="px-6 py-3 text-muted-foreground">
                            {proposal.totalEquipmentQuantity} / {proposal.totalSampleQuantity}
                          </td>
                          {canSeePrices && (
                            <td className="px-6 py-3 text-right font-medium">
                              {money(proposalValue(proposal)) ?? ""}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <ClientFormDialog
            open={isFormOpen}
            client={client}
            onOpenChange={setIsFormOpen}
            onSaved={handleSaved}
          />
        </>
      )}
    </AdminLayout>
  );
};

export default ClienteDetalhes;
