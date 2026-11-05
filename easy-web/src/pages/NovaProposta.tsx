import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import ProposalItemsBuilder from "@/components/ProposalItemsBuilder";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { createProposal, getClients, getEquipments, getServices } from "@/lib/catalog";
import {
  createEmptyDraftItem,
  DraftProposalItem,
  draftItemSubtotal,
  draftItemsToPayload,
  validateDraftItems,
} from "@/lib/proposal-draft";
import { queryKeys } from "@/lib/query-keys";
import { isEngenheiro } from "@/lib/roles";

const NovaProposta = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { canSeePrices, money } = useCanSeePrices();
  const [clientId, setClientId] = useState("");
  const [contactId, setContactId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftProposalItem[]>(() => [createEmptyDraftItem()]);
  const [errorMessage, setErrorMessage] = useState("");

  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: getClients });
  const equipmentsQuery = useQuery({
    queryKey: queryKeys.catalog.equipments,
    queryFn: () => getEquipments({ includeInactive: true }),
  });
  const servicesQuery = useQuery({
    queryKey: queryKeys.catalog.services,
    queryFn: () => getServices(),
  });

  const clients = clientsQuery.data ?? [];
  const equipments = equipmentsQuery.data ?? [];
  const services = useMemo(() => servicesQuery.data ?? [], [servicesQuery.data]);
  const isLoading = clientsQuery.isLoading || equipmentsQuery.isLoading || servicesQuery.isLoading;
  const loadError = clientsQuery.error ?? equipmentsQuery.error ?? servicesQuery.error;

  const selectedClient = clients.find((client) => client.id === clientId);
  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services],
  );

  const subtotals = items.map((item) => draftItemSubtotal(item, serviceById));
  const total = subtotals.every((value) => value !== null)
    ? subtotals.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    : null;
  const totalEquipments = items.reduce((sum, item) => sum + (Number(item.equipmentQuantity) || 0), 0);
  const totalSamples = items.reduce((sum, item) => sum + (Number(item.sampleQuantity) || 0), 0);

  const createMutation = useMutation({
    mutationFn: createProposal,
    onSuccess: (proposal) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(proposal.clientId) });
      navigate(`/propostas/${proposal.id}`);
    },
    onError: (error) =>
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível criar a proposta.",
      ),
  });

  const handleSubmit = () => {
    setErrorMessage("");

    if (!clientId) {
      setErrorMessage("Selecione um cliente.");
      return;
    }

    const validation = validateDraftItems(items);
    if (validation) {
      setErrorMessage(validation);
      return;
    }

    createMutation.mutate({
      clientId,
      contactId: contactId || undefined,
      notes: notes.trim() || undefined,
      items: draftItemsToPayload(items),
    });
  };

  if (isEngenheiro(session?.user.role)) {
    return (
      <AdminLayout title="Nova Proposta">
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Apenas usuários Comercial ou Admin podem criar propostas.
        </p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Nova Proposta">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Nova Proposta</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Escolha o cliente e monte os itens: equipamento, tecnologia, quantidades e serviços.
        </p>
      </div>

      {(errorMessage || loadError) && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage ||
            (loadError instanceof Error ? loadError.message : "Não foi possível carregar os dados.")}
        </p>
      )}

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 space-y-8">
          <section>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                1
              </span>
              <h2 className="font-heading text-lg font-semibold">Cliente e contato</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Cliente
                </label>
                <select
                  value={clientId}
                  onChange={(event) => {
                    setClientId(event.target.value);
                    setContactId("");
                  }}
                  disabled={isLoading || clients.length === 0}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">
                    {isLoading ? "Carregando clientes..." : "Selecione um cliente"}
                  </option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.tradeName ? `${client.tradeName} (${client.name})` : client.name} -{" "}
                      {client.cnpj}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Contato
                </label>
                <select
                  value={contactId}
                  onChange={(event) => setContactId(event.target.value)}
                  disabled={!selectedClient}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">Contato principal (padrão)</option>
                  {selectedClient?.contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name}
                      {contact.role ? ` - ${contact.role}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Observações
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Informações adicionais para a proposta (opcional)"
                  className="w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>
          </section>

          <section>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                2
              </span>
              <h2 className="font-heading text-lg font-semibold">Itens da proposta</h2>
            </div>
            {isLoading ? (
              <p className="rounded-lg border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Carregando catálogo...
              </p>
            ) : (
              <ProposalItemsBuilder
                items={items}
                onChange={setItems}
                equipments={equipments}
                services={services}
                disabled={createMutation.isPending}
              />
            )}
          </section>
        </div>

        <aside className="w-full lg:w-80">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-semibold">Resumo da Proposta</h3>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Itens</dt>
                <dd className="font-medium">{items.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Equipamentos</dt>
                <dd className="font-medium">{totalEquipments}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Amostras</dt>
                <dd className="font-medium">{totalSamples}</dd>
              </div>
            </dl>

            {canSeePrices && (
              <>
                <div className="mt-4 space-y-2">
                  {items.map((item, index) =>
                    subtotals[index] !== null && item.serviceIds.length > 0 ? (
                      <div key={item.key} className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Item {index + 1}</span>
                        <span className="font-medium">{money(subtotals[index])}</span>
                      </div>
                    ) : null,
                  )}
                </div>
                {total !== null && (
                  <>
                    <div className="my-4 border-t border-border" />
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-semibold">Total Geral</span>
                      <span className="font-heading text-xl font-bold">{money(total)}</span>
                    </div>
                  </>
                )}
              </>
            )}

            <button
              type="button"
              disabled={createMutation.isPending || isLoading}
              onClick={handleSubmit}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {createMutation.isPending ? "Criando..." : "Criar Proposta"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
};

export default NovaProposta;
