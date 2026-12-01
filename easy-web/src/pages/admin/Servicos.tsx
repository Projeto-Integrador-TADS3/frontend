import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import AuditHistoryLink from "@/components/AuditHistoryLink";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { ChevronLeft, ChevronRight, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  AUDIT_ENTITIES,
  ServiceDto,
  EquipmentDto,
  CreateServicePayload,
  UpdateServicePayload,
  getServices,
  createService,
  updateService,
  deleteService,
  getEquipments,
  getServiceTypeLabel,
  formatHours,
  VERSIONED_ENTITIES,
} from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { canManagePricing } from "@/lib/roles";
import ServicePricingSection, { type ServicePricingForm } from "@/components/service/ServicePricingSection";
import NatelBadge from "@/components/proposal/NatelBadge";
import { SERVICE_CLASSIFICATION, normalizeClassification } from "@/lib/natel";
import { computeFinalPrice, computeTotalHours, isNonNegativeAmount, validateRoleHour } from "@/lib/service-pricing";

const SERVICE_TYPE_EXTERNO = "2";
const SERVICE_TYPE_INTERNO = "1";

type ServiceForm = ServicePricingForm & {
  equipmentId: string;
  description: string;
  deadlineDays: string;
  type: string;
  /** "" = sem classificação NATEL. */
  classification: string;
};

const emptyForm: ServiceForm = {
  equipmentId: "",
  description: "",
  deadlineDays: "",
  type: SERVICE_TYPE_INTERNO,
  classification: "",
  financialPrice: "",
  commercialPrice: "",
  commercialWeight: "100",
  roleHours: [],
};

const moneyField = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : "";

const Servicos = () => {
  const { session } = useAuth();
  const role = session?.user.role;
  const canPrice = canManagePricing(role);
  const { canSeePrices, money } = useCanSeePrices();
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [search, setSearch] = useState("");
  const [filterEquipmentId, setFilterEquipmentId] = useState("");
  const [filterType, setFilterType] = useState("");
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<ServiceDto | null>(null);
  /** Só reenviamos a composição de horas se ela mudou: enviar [] zeraria o preço-base de serviços antigos. */
  const [roleHoursDirty, setRoleHoursDirty] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const getEquipmentName = (equipmentId: string) =>
    equipments.find((e) => e.id === equipmentId)?.name ?? "—";

  const loadData = () => {
    setIsLoading(true);
    setErrorMessage("");

    Promise.all([getServices(), getEquipments({ includeInactive: true })])
      .then(([servicesData, equipmentsData]) => {
        setServices(servicesData);
        setEquipments(equipmentsData);
      })
      .catch((error) => {
        setErrorMessage(
          error instanceof Error ? error.message : "Não foi possível carregar serviços.",
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();

    return services.filter((service) => {
      if (term && !service.description.toLowerCase().includes(term)) {
        return false;
      }

      if (filterEquipmentId && service.equipmentId !== filterEquipmentId) {
        return false;
      }

      if (filterType && String(Number(service.type)) !== filterType) {
        return false;
      }

      return true;
    });
  }, [services, search, filterEquipmentId, filterType]);

  const knownRoles = useMemo(
    () => Array.from(new Set(services.flatMap((service) => (service.roleHours ?? []).map((item) => item.role)))),
    [services],
  );

  const isExterno = form.type === SERVICE_TYPE_EXTERNO;
  /** O prazo de serviço Externo é definido pelo Engenheiro; Comercial e Admin só visualizam. */
  const deadlineReadOnly =
    canPrice && (isExterno || String(Number(editingService?.type)) === SERVICE_TYPE_EXTERNO);

  const pricingValid =
    !canPrice ||
    (isNonNegativeAmount(form.financialPrice) &&
      isNonNegativeAmount(form.commercialPrice) &&
      form.roleHours.every((row) => validateRoleHour(row) === null));

  const canSubmit =
    (editingServiceId ? true : !!form.equipmentId) &&
    form.description.trim() &&
    pricingValid &&
    form.deadlineDays !== "" &&
    form.type &&
    !isSubmitting;

  const changeType = (type: string) => setForm((current) => ({ ...current, type }));

  const openCreateForm = () => {
    setForm(
      canPrice ? emptyForm : { ...emptyForm, type: SERVICE_TYPE_EXTERNO },
    );
    setEditingServiceId(null);
    setEditingService(null);
    setRoleHoursDirty(false);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const openEditForm = (service: ServiceDto) => {
    setForm({
      equipmentId: service.equipmentId,
      description: service.description,
      deadlineDays: String(service.deadlineDays),
      type: String(Number(service.type)),
      classification: String(normalizeClassification(service.classification) ?? ""),
      financialPrice: moneyField(service.financialPrice ?? service.price),
      commercialPrice: moneyField(service.commercialPrice ?? service.price),
      commercialWeight: moneyField(service.commercialWeight) || "100",
      roleHours: (service.roleHours ?? []).map((item) => ({
        role: item.role,
        hours: String(item.hours),
        hourlyRate: moneyField(item.hourlyRate) || "0",
      })),
    });
    setEditingServiceId(service.id);
    setEditingService(service);
    setRoleHoursDirty(false);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const closeForm = () => {
    setForm(emptyForm);
    setEditingServiceId(null);
    setEditingService(null);
    setRoleHoursDirty(false);
    setIsFormOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha todos os campos do serviço.");
      return;
    }

    setIsSubmitting(true);

    // Engenheiro nunca envia campos de preço: o backend mantém os valores atuais.
    const financialPrice = Number(form.financialPrice);
    const commercialPrice = Number(form.commercialPrice);
    const commercialWeight = Number(form.commercialWeight || 100);
    const pricing = canPrice
      ? {
          price: computeFinalPrice(financialPrice, commercialPrice, commercialWeight),
          financialPrice,
          commercialPrice,
          commercialWeight,
          ...(!editingServiceId || roleHoursDirty
            ? {
                roleHours: form.roleHours.map((row) => ({
                  role: row.role.trim(),
                  hours: Number(row.hours),
                  hourlyRate: Number(row.hourlyRate),
                })),
              }
            : {}),
        }
      : {};

    try {
      if (editingServiceId) {
        const payload: UpdateServicePayload = {
          description: form.description.trim(),
          classification: form.classification === "" ? null : Number(form.classification),
          ...pricing,
          deadlineDays: Number(form.deadlineDays),
          type: Number(form.type),
        };
        const updated = await updateService(editingServiceId, payload);
        setServices((current) =>
          current.map((service) => (service.id === updated.id ? updated : service)),
        );
        setMessage("Serviço atualizado com sucesso.");
      } else {
        const payload: CreateServicePayload = {
          equipmentId: form.equipmentId,
          description: form.description.trim(),
          classification: form.classification === "" ? null : Number(form.classification),
          ...pricing,
          deadlineDays: Number(form.deadlineDays),
          type: Number(form.type),
        };
        const created = await createService(payload);
        setServices((current) => [created, ...current]);
        setMessage("Serviço cadastrado com sucesso.");
      }

      closeForm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar o serviço.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (service: ServiceDto) => {
    const confirmed = window.confirm(`Excluir o serviço "${service.description}"?`);

    if (!confirmed) {
      return;
    }

    setMessage("");
    setErrorMessage("");

    try {
      await deleteService(service.id);
      setServices((current) => current.filter((item) => item.id !== service.id));
      setMessage("Serviço excluído com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir o serviço.",
      );
    }
  };

  return (
    <AdminLayout title="Serviços">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Serviços</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte e mantenha os serviços cadastrados no sistema.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Adicionar Serviço
        </button>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <div className="flex items-center justify-between gap-3 pr-6">
                <DialogTitle>{editingServiceId ? "Editar serviço" : "Novo serviço"}</DialogTitle>
                {editingServiceId && (
                  <div className="flex items-center gap-3">
                    <VersionHistoryDialog
                      entityName={VERSIONED_ENTITIES.Service}
                      entityId={editingServiceId}
                      title={form.description}
                    />
                    <AuditHistoryLink entityName={AUDIT_ENTITIES.Service} entityId={editingServiceId} />
                  </div>
                )}
              </div>
            </DialogHeader>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Equipamento</label>
                <select
                  value={form.equipmentId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, equipmentId: event.target.value }))
                  }
                  disabled={!!editingServiceId}
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Selecione um equipamento</option>
                  {equipments.map((equipment) => (
                    <option key={equipment.id} value={equipment.id}>
                      {equipment.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Descrição</label>
                <input
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Descrição do serviço"
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground" htmlFor="service-deadline">Prazo (dias)</label>
                <input
                  id="service-deadline"
                  type="number"
                  min="0"
                  value={form.deadlineDays}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, deadlineDays: event.target.value }))
                  }
                  readOnly={deadlineReadOnly}
                  aria-readonly={deadlineReadOnly}
                  placeholder="0"
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground read-only:cursor-not-allowed read-only:bg-muted read-only:text-muted-foreground"
                />
                {deadlineReadOnly && (
                  <p className="text-[11px] text-muted-foreground">
                    Serviço Externo: o prazo é definido pelo Engenheiro.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Tipo</label>
                <select
                  value={form.type}
                  onChange={(event) => changeType(event.target.value)}
                  disabled={!canPrice}
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value={SERVICE_TYPE_INTERNO}>Interno</option>
                  <option value={SERVICE_TYPE_EXTERNO} disabled={canPrice && !editingServiceId}>
                    Externo
                  </option>
                </select>
                {canPrice && !editingServiceId && (
                  <p className="text-[11px] text-muted-foreground">
                    Serviço Externo é cadastrado apenas pelo Engenheiro.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground" htmlFor="service-classification">
                  Classificação (selo NATEL)
                </label>
                <select
                  id="service-classification"
                  value={form.classification}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, classification: event.target.value }))
                  }
                  className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
                >
                  <option value="">Sem classificação</option>
                  <option value={SERVICE_CLASSIFICATION.Rastreavel}>Rastreável</option>
                  <option value={SERVICE_CLASSIFICATION.Acreditado}>Acreditado</option>
                </select>
                <p className="text-[11px] text-muted-foreground">
                  Rastreáveis e Acreditados não podem ser misturados na mesma proposta.
                </p>
              </div>
            </div>

            {canPrice && (
              <ServicePricingSection
                value={form}
                onChange={(patch) => {
                  if (patch.roleHours) setRoleHoursDirty(true);
                  setForm((current) => ({ ...current, ...patch }));
                }}
                savedBasePrice={editingService?.basePrice}
                knownRoles={knownRoles}
              />
            )}

            <DialogFooter className="mt-6">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? "Salvando..." : "Salvar"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar serviço..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <select
          value={filterEquipmentId}
          onChange={(event) => setFilterEquipmentId(event.target.value)}
          className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-foreground"
        >
          <option value="">Todos os equipamentos</option>
          {equipments.map((equipment) => (
            <option key={equipment.id} value={equipment.id}>
              {equipment.name}
            </option>
          ))}
        </select>

        <select
          value={filterType}
          onChange={(event) => setFilterType(event.target.value)}
          className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-foreground"
        >
          <option value="">Todos os tipos</option>
          <option value="1">Interno</option>
          <option value="2">Externo</option>
        </select>
      </div>

      {message && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {errorMessage && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Descrição</th>
                <th className="px-6 py-4">Equipamento</th>
                {canSeePrices && <th className="px-6 py-4">Preço final</th>}
                {canSeePrices && <th className="px-6 py-4">Preço-base</th>}
                {canSeePrices && <th className="px-6 py-4">Horas</th>}
                <th className="px-6 py-4">Prazo</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={canSeePrices ? 8 : 5}>
                    Carregando serviços...
                  </td>
                </tr>
              )}

              {!isLoading && filteredServices.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={canSeePrices ? 8 : 5}>
                    Nenhum serviço encontrado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredServices.map((service) => (
                  <tr
                    key={service.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4 font-medium">
                      {service.description}
                      <NatelBadge classification={service.classification} compact={false} className="ml-2 align-middle" />
                      {service.version ? (
                        <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          v{service.version}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {getEquipmentName(service.equipmentId)}
                    </td>
                    {canSeePrices && (
                      <td className="px-6 py-4 text-muted-foreground">
                        {money(service.price) ?? ""}
                      </td>
                    )}
                    {canSeePrices && (
                      <td className="px-6 py-4 text-muted-foreground">
                        {money(service.basePrice) ?? ""}
                      </td>
                    )}
                    {canSeePrices && (
                      <td className="px-6 py-4 text-muted-foreground">
                        {(service.roleHours ?? []).length > 0
                          ? formatHours(computeTotalHours(service.roleHours ?? []))
                          : "—"}
                      </td>
                    )}
                    <td className="px-6 py-4 text-muted-foreground">
                      {service.deadlineDays} dias
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          Number(service.type) === 1
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {getServiceTypeLabel(service.type)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <VersionHistoryDialog
                          entityName={VERSIONED_ENTITIES.Service}
                          entityId={service.id}
                          title={service.description}
                          iconOnly
                        />
                        {(canPrice || Number(service.type) === 2) && (
                          <button
                            type="button"
                            onClick={() => openEditForm(service)}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            aria-label="Editar serviço"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(service)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Excluir serviço"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredServices.length} de {services.length} serviços
          </p>
          <div className="flex items-center gap-1">
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-sm font-medium text-background">
              1
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Servicos;
