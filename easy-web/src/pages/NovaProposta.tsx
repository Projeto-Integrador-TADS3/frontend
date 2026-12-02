import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, History, Undo2 } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import FormCombobox from "@/components/FormCombobox";
import ProposalItemsBuilder from "@/components/ProposalItemsBuilder";
import DeliverableChips from "@/components/proposal/DeliverableChips";
import DocumentTextsSection, { DOCUMENT_TEXTS_SECTION_ID } from "@/components/proposal/DocumentTextsSection";
import { focusField, showApiErrorToast, showIssuesToast, showSuccessToast } from "@/components/proposal/form-toasts";
import { CommercialFields, DeliveryFields, RequestFields } from "@/components/proposal/ProposalDetailsForm";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { useDocumentTextsDraft, type DocumentTextsEdit } from "@/hooks/use-document-texts-draft";
import { readLocalValue, useLocalDraft, writeLocalValue } from "@/hooks/use-local-draft";
import {
  createProposal,
  formatDateTime,
  getCertificationBodies,
  getClients,
  getEquipments,
  getLaboratories,
  getProposal,
  getProposalDocumentModel,
  getProposalList,
  getServices,
  getUsers,
  PROPOSAL_LANGUAGE_LABELS,
  type ProposalDto,
} from "@/lib/catalog";
import {
  createEmptyDraftItem,
  DraftProposalItem,
  draftItemsToPayload,
  draftTotal,
  draftTotalsByType,
  listDraftItemIssues,
} from "@/lib/proposal-draft";
import {
  computeDiscount,
  createDetailsDraft,
  defaultPaymentMethod,
  detailsDraftToPayload,
  listDetailsIssues,
  prefillFromLastProposal,
  undoPrefill,
  type ProposalDetailsDraft,
} from "@/lib/proposal-details-draft";
import {
  draftFromTexts,
  draftToRequest,
  listDraftIssues,
  textsForLanguage,
} from "@/lib/proposal-document";
import { detailsIssueTarget, firstIssueTarget, toIssues } from "@/lib/proposal-form-feedback";
import { queryKeys } from "@/lib/query-keys";
import { isAdmin as isAdminRole, isEngenheiro } from "@/lib/roles";

interface FormDraft {
  clientId: string;
  contactId: string;
  notes: string;
  items: DraftProposalItem[];
  details: ProposalDetailsDraft;
  /** Ajuste dos textos do documento ainda não enviado (por idioma). */
  documentEdit?: DocumentTextsEdit | null;
}

interface Prefill {
  displayCode: string;
  /** Como estava antes de repetir a última proposta. */
  before: ProposalDetailsDraft;
  /** O que o preenchimento colocou. */
  applied: ProposalDetailsDraft;
}

const draftStorageKey = (userId?: string) => `easy:nova-proposta:v2:${userId ?? "anon"}`;
const lastLabStorageKey = (userId?: string) => `easy:ultimo-laboratorio:${userId ?? "anon"}`;

const isFormDraft = (value: unknown): value is FormDraft => {
  const draft = value as FormDraft | null;
  return !!draft && typeof draft.clientId === "string" && Array.isArray(draft.items) && !!draft.details;
};

const MAX_PENDING_SHOWN = 3;
const ITEMS_SECTION_ID = "proposal-items";

const Section = ({ step, title, description, children }: { step: number; title: string; description?: string; children: ReactNode }) => (
  <section>
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
        {step}
      </span>
      <div>
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    </div>
    {children}
  </section>
);

const SummaryRow = ({ label, value, strong }: { label: string; value: ReactNode; strong?: boolean }) => (
  <div className="flex justify-between gap-3">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className={strong ? "font-semibold" : "font-medium"}>{value}</dd>
  </div>
);

const NovaProposta = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const user = session?.user;
  const isAdmin = isAdminRole(user?.role);
  const { canSeePrices, money } = useCanSeePrices();

  const [clientId, setClientId] = useState("");
  const [contactId, setContactId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftProposalItem[]>(() => [createEmptyDraftItem()]);
  const [details, setDetails] = useState<ProposalDetailsDraft>(() => createDetailsDraft());
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [prefill, setPrefill] = useState<Prefill | null>(null);
  const prefilledFor = useRef<string | null>(null);


  // Textos e cláusulas do documento só desta proposta: partem do modelo da empresa no idioma escolhido.
  const modelQuery = useQuery({
    queryKey: queryKeys.proposalDocumentModel,
    queryFn: getProposalDocumentModel,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const model = modelQuery.data;
  const modelTexts = useMemo(() => (model ? textsForLanguage(model.texts, details.language) : undefined), [model, details.language]);
  const initialDocumentDraft = useMemo(() => (modelTexts ? draftFromTexts(modelTexts) : undefined), [modelTexts]);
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

  const formValue = useMemo<FormDraft>(
    () => ({ clientId, contactId, notes, items, details, documentEdit: documentTexts.edit }),
    [clientId, contactId, notes, items, details, documentTexts.edit],
  );
  const localDraft = useLocalDraft({
    key: draftStorageKey(user?.id),
    value: formValue,
    shouldSave: !!clientId || items.some((item) => item.equipmentId) || !!notes.trim() || !!documentTexts.edit,
    isValid: isFormDraft,
  });

  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: getClients });
  const equipmentsQuery = useQuery({
    queryKey: queryKeys.catalog.equipments,
    queryFn: () => getEquipments({ includeInactive: true }),
  });
  const servicesQuery = useQuery({ queryKey: queryKeys.catalog.services, queryFn: () => getServices() });
  const laboratoriesQuery = useQuery({ queryKey: queryKeys.catalog.laboratories, queryFn: () => getLaboratories() });
  const bodiesQuery = useQuery({ queryKey: queryKeys.catalog.certificationBodies, queryFn: () => getCertificationBodies() });
  const usersQuery = useQuery({ queryKey: queryKeys.users, queryFn: getUsers, enabled: isAdmin });
  const lastProposalQuery = useQuery({
    queryKey: queryKeys.clientLastProposal(clientId),
    enabled: !!clientId,
    queryFn: async (): Promise<ProposalDto | null> => {
      const list = await getProposalList({ clientId, pageSize: 1, sort: "-createdAt" });
      return list.items[0] ? getProposal(list.items[0].id) : null;
    },
  });

  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data]);
  const equipments = equipmentsQuery.data ?? [];
  const services = useMemo(() => servicesQuery.data ?? [], [servicesQuery.data]);
  const laboratories = useMemo(() => laboratoriesQuery.data ?? [], [laboratoriesQuery.data]);
  const certificationBodies = useMemo(() => bodiesQuery.data ?? [], [bodiesQuery.data]);
  const isLoading = clientsQuery.isLoading || equipmentsQuery.isLoading || servicesQuery.isLoading;
  const loadError = clientsQuery.error ?? equipmentsQuery.error ?? servicesQuery.error;
  const selectedClient = clients.find((client) => client.id === clientId);
  const clientTerms = selectedClient?.defaultPaymentTerms;

  // Laboratório: o único ativo, ou o último que este usuário usou.
  useEffect(() => {
    if (laboratories.length === 0) return;
    setDetails((current) => {
      if (laboratories.some((lab) => lab.id === current.laboratoryId)) return current;
      if (laboratories.length === 1) return { ...current, laboratoryId: laboratories[0].id };
      const lastUsed = readLocalValue(lastLabStorageKey(user?.id));
      return laboratories.some((lab) => lab.id === lastUsed) ? { ...current, laboratoryId: lastUsed ?? "" } : current;
    });
  }, [laboratories, user?.id]);

  // Cliente escolhido: repete a configuração da última proposta dele (uma vez por cliente).
  // Ao trocar de cliente, o que veio do cliente anterior é desfeito antes.
  const lastProposal = lastProposalQuery.data;
  useEffect(() => {
    if (!clientId || !selectedClient || prefilledFor.current === clientId) return;
    if (lastProposal === undefined) return; // ainda carregando
    prefilledFor.current = clientId;

    const base = prefill ? undoPrefill(details, prefill.before, prefill.applied) : details;
    if (!lastProposal) {
      setPrefill(null);
      setDetails({ ...base, paymentMethod: defaultPaymentMethod(clientTerms), installments: "" });
      return;
    }

    const applied = prefillFromLastProposal(base, lastProposal, {
      clientDefaultTerms: clientTerms,
      activeLaboratoryIds: laboratories.map((lab) => lab.id),
      activeBodyIds: certificationBodies.map((body) => body.id),
    });
    setPrefill({ displayCode: lastProposal.displayCode || lastProposal.code, before: base, applied });
    setDetails(applied);
  }, [clientId, selectedClient, clientTerms, lastProposal, laboratories, certificationBodies, details, prefill]);

  const restoreDraft = () => {
    const saved = localDraft.restore();
    if (!saved) return;
    prefilledFor.current = saved.clientId || null;
    setClientId(saved.clientId);
    setContactId(saved.contactId);
    setNotes(saved.notes);
    setItems(saved.items.length > 0 ? saved.items : [createEmptyDraftItem()]);
    setDetails({ ...createDetailsDraft(), ...saved.details });
    documentTexts.restore(saved.documentEdit ?? null);
    setPrefill(null);
  };

  const serviceById = useMemo(() => new Map(services.map((service) => [service.id, service])), [services]);
  const hasAccreditedItem = items.some((item) => item.serviceIds.some((id) => serviceById.get(id)?.isAccredited));
  const total = draftTotal(items, serviceById);
  const byType = draftTotalsByType(items, serviceById);
  const discount = computeDiscount(total, details.discountType, details.discountValue);
  const totalEquipments = items.reduce((sum, item) => sum + (Number(item.equipmentQuantity) || 0), 0);
  const totalSamples = items.reduce((sum, item) => sum + (Number(item.sampleQuantity) || 0), 0);
  const maxDeadline = items
    .flatMap((item) => item.serviceIds.map((id) => serviceById.get(id)?.deadlineDays ?? 0))
    .reduce((max, days) => Math.max(max, days), 0);

  // Ajuste dos textos só entra na conferência (e no envio) quando a pessoa mexeu nele.
  const documentIssues = documentTexts.dirty && documentTexts.draft && model ? listDraftIssues(documentTexts.draft, model.allowedTokens) : [];
  const pendingIssues = [
    ...toIssues(clientId ? [] : ["Selecione um cliente."], "clientId"),
    ...toIssues(listDraftItemIssues(items), ITEMS_SECTION_ID),
    ...toIssues(
      listDetailsIssues(details, {
        total,
        activeLaboratories: laboratories.length,
        clientDefaultTerms: clientTerms,
      }),
      detailsIssueTarget,
    ),
    ...toIssues(documentIssues, DOCUMENT_TEXTS_SECTION_ID),
  ];
  const pending = pendingIssues.map((issue) => issue.message);
  const documentOverride =
    documentTexts.draft && modelTexts && initialDocumentDraft
      ? draftToRequest(documentTexts.draft, modelTexts, initialDocumentDraft)
      : undefined;

  const createMutation = useMutation({
    mutationFn: createProposal,
    onSuccess: (proposal) => {
      localDraft.clear();
      if (details.laboratoryId) writeLocalValue(lastLabStorageKey(user?.id), details.laboratoryId);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(proposal.clientId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientLastProposal(proposal.clientId) });
      showSuccessToast("Proposta criada", proposal.displayCode || proposal.code);
      navigate(`/propostas/${proposal.id}`);
    },
    onError: (error) => showApiErrorToast(error, "Não foi possível criar a proposta."),
  });

  const handleSubmit = () => {
    if (pendingIssues.length > 0) {
      showIssuesToast("Confira antes de criar a proposta", pending);
      const target = firstIssueTarget(pendingIssues);
      if (target === DOCUMENT_TEXTS_SECTION_ID) setDocumentsOpen(true);
      window.requestAnimationFrame(() => focusField(target));
      return;
    }

    createMutation.mutate({
      clientId,
      contactId: contactId || undefined,
      notes: notes.trim() || undefined,
      items: draftItemsToPayload(items),
      ...detailsDraftToPayload(details, { isAdmin }),
      documentOverride,
    });
  };

  if (isEngenheiro(user?.role)) {
    return (
      <AdminLayout title="Nova Proposta">
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Apenas usuários Comercial ou Admin podem criar propostas.
        </p>
      </AdminLayout>
    );
  }

  const busy = createMutation.isPending;

  return (
    <AdminLayout title="Nova Proposta">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Nova Proposta</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cliente e solicitação, itens, o que será entregue e as condições comerciais.
        </p>
      </div>

      {localDraft.pending && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-accent/40 px-4 py-3 text-sm">
          <span className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            Você tem um rascunho de {formatDateTime(localDraft.pending.savedAt)} salvo neste navegador.
          </span>
          <span className="flex gap-2">
            <button type="button" onClick={localDraft.discard} className="rounded-md px-3 py-1.5 font-medium text-muted-foreground hover:bg-accent">
              Descartar
            </button>
            <button type="button" onClick={restoreDraft} className="rounded-md bg-foreground px-3 py-1.5 font-semibold text-background hover:opacity-90">
              Continuar
            </button>
          </span>
        </div>
      )}

      {loadError && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {loadError instanceof Error ? loadError.message : "Não foi possível carregar os dados."}
        </p>
      )}

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="min-w-0 flex-1 space-y-10">
          <Section step={1} title="Cliente e solicitação">
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="clientId" className="mb-1.5 block text-sm font-medium text-muted-foreground">
                    Cliente
                  </label>
                  <FormCombobox
                    id="clientId"
                    value={clientId}
                    disabled={isLoading || busy}
                    placeholder={isLoading ? "Carregando clientes..." : "Selecione um cliente"}
                    searchPlaceholder="Buscar por nome ou CNPJ..."
                    emptyText="Nenhum cliente encontrado."
                    onChange={(value) => {
                      setClientId(value);
                      setContactId("");
                    }}
                    options={clients.map((client) => ({
                      value: client.id,
                      label: client.tradeName || client.name,
                      description: [client.tradeName ? client.name : null, client.cnpj].filter(Boolean).join(" · "),
                      keywords: [client.cnpj.replace(/\D/g, ""), client.name],
                    }))}
                  />
                </div>
                <div>
                  <label htmlFor="contactId" className="mb-1.5 block text-sm font-medium text-muted-foreground">
                    Contato
                  </label>
                  <select
                    id="contactId"
                    value={contactId}
                    onChange={(event) => setContactId(event.target.value)}
                    disabled={!selectedClient || busy}
                    className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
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
              </div>

              {prefill && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-accent/40 px-4 py-2.5 text-sm">
                  <span>
                    Laboratório, organismo, entregáveis, idiomas e pagamento repetidos da{" "}
                    <strong className="font-semibold">{prefill.displayCode}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDetails((current) => undoPrefill(current, prefill.before, prefill.applied));
                      setPrefill(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Desfazer
                  </button>
                </div>
              )}

              <RequestFields
                draft={details}
                onChange={patchDetails}
                laboratories={laboratories}
                certificationBodies={certificationBodies}
                disabled={busy}
              />
            </div>
          </Section>

          <Section step={2} title="Itens da proposta" description="Equipamento, tecnologia, quantidades e serviços.">
            {isLoading ? (
              <p className="rounded-lg border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Carregando catálogo...
              </p>
            ) : (
              <div id={ITEMS_SECTION_ID} className="scroll-mt-24">
                <ProposalItemsBuilder
                  items={items}
                  onChange={setItems}
                  equipments={equipments}
                  services={services}
                  disabled={busy}
                />
              </div>
            )}
          </Section>

          <Section step={3} title="Entrega" description="O que o cliente recebe ao final e em que idioma.">
            <DeliveryFields draft={details} onChange={patchDetails} disabled={busy} automaticSeal={hasAccreditedItem} />
          </Section>

          <Section step={4} title="Condições comerciais">
            <div className="space-y-5">
              <CommercialFields
                draft={details}
                onChange={patchDetails}
                total={total}
                clientId={clientId || undefined}
                clientDefaultTerms={clientTerms}
                isAdmin={isAdmin}
                users={usersQuery.data ?? []}
                currentUserId={user?.id}
                currentUserName={user?.name}
                disabled={busy}
              />
              <div>
                <label htmlFor="notes" className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Observações
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Informações adicionais para a proposta (opcional)"
                  className="w-full resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>
          </Section>

          <DocumentTextsSection
            step={5}
            open={documentsOpen}
            onOpenChange={setDocumentsOpen}
            loading={modelQuery.isLoading}
            error={modelQuery.error ? (modelQuery.error instanceof Error ? modelQuery.error.message : "Não foi possível carregar o modelo da proposta.") : undefined}
            notConfigured={!!model && !model.isConfigured}
            texts={modelTexts}
            allowedTokens={model?.allowedTokens ?? []}
            deliverables={details.deliverables}
            draft={documentTexts.draft}
            onChange={documentTexts.setDraft}
            onRestoreModel={documentTexts.reset}
            disabled={busy}
            hint={`Textos em ${PROPOSAL_LANGUAGE_LABELS[details.language] ?? "Português"}, o idioma da proposta (escolhido em Entrega). Trocar o idioma troca o conjunto de textos.`}
          />
        </div>

        <aside className="w-full lg:w-80">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-6 shadow-sm">
            <h3 className="font-heading text-lg font-semibold">Resumo da Proposta</h3>

            <dl className="mt-4 space-y-2 text-sm">
              <SummaryRow label="Itens" value={items.length} />
              <SummaryRow label="Equipamentos" value={totalEquipments} />
              <SummaryRow label="Amostras" value={totalSamples} />
              <SummaryRow label="Prazo máximo" value={maxDeadline > 0 ? `${maxDeadline} dias` : "—"} />
            </dl>

            <DeliverableChips deliverables={details.deliverables} size="full" className="mt-4" />

            {canSeePrices && total !== null && (
              <>
                <div className="my-4 border-t border-border" />
                <dl className="space-y-2 text-sm">
                  {byType && (
                    <>
                      <SummaryRow label="Interno" value={money(byType.internal)} />
                      <SummaryRow label="Subcontratado" value={money(byType.subcontracted)} />
                    </>
                  )}
                  <SummaryRow label="Subtotal" value={money(total)} />
                  {discount && discount.amount > 0 && (
                    <SummaryRow label="Desconto" value={`− ${money(discount.amount)}`} />
                  )}
                </dl>
                <div className="my-4 border-t border-border" />
                <div className="flex items-center justify-between">
                  <span className="font-heading font-semibold">Valor final</span>
                  <span className="font-heading text-xl font-bold">{money(discount?.finalPrice ?? total)}</span>
                </div>
              </>
            )}

            <button
              type="button"
              disabled={busy || isLoading}
              onClick={handleSubmit}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Criando..." : "Criar Proposta"}
              <ArrowRight className="h-4 w-4" />
            </button>
            {pending.length > 0 && (
              <div className="mt-3 text-xs text-muted-foreground">
                <p className="font-medium">Falta:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {pending.slice(0, MAX_PENDING_SHOWN).map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
                {pending.length > MAX_PENDING_SHOWN && (
                  <p className="mt-1">e mais {pending.length - MAX_PENDING_SHOWN}.</p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
};

export default NovaProposta;
