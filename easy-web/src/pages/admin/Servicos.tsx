import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import AuditHistoryLink from "@/components/AuditHistoryLink";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import EquipmentFields, {
  emptyEquipmentForm,
  EquipmentFormValue,
  equipmentFormSignature,
  equipmentFormToPayload,
  equipmentToForm,
  isEquipmentFormValid,
} from "@/components/equipment/EquipmentFields";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { ChevronLeft, ChevronRight, Eye, Info, Pencil, Plus, Save, Search, Trash2 } from "lucide-react";
import {
  AUDIT_ENTITIES,
  ServiceDto,
  EquipmentDto,
  ManufacturerDto,
  CreateServicePayload,
  UpdateServicePayload,
  getServices,
  createService,
  updateService,
  deleteService,
  getEquipments,
  getManufacturers,
  getTechnologies,
  getEquipmentTypeLabel,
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
import { canManageCatalog, canManagePricing, ROLES } from "@/lib/roles";
import ServicePricingSection, { type ServicePricingForm } from "@/components/service/ServicePricingSection";
import NatelBadge from "@/components/proposal/NatelBadge";
import { classificationOf } from "@/lib/natel";
import { computeFinalPrice, isNonNegativeAmount, validateRoleHour } from "@/lib/service-pricing";

const SERVICE_TYPE_EXTERNO = "2";
const SERVICE_TYPE_INTERNO = "1";

type ServiceForm = ServicePricingForm & {
  /** Equipamento escolhido na busca; vazio quando o equipamento é novo. */
  equipmentId: string;
  equipment: EquipmentFormValue;
  /** Nome da tecnologia do serviço (uma das tecnologias do equipamento). */
  technologyName: string;
  deadlineDays: string;
  type: string;
  engineerHours: string;
  technicianHours: string;
};

const emptyForm = (): ServiceForm => ({
  equipmentId: "",
  equipment: emptyEquipmentForm(),
  technologyName: "",
  deadlineDays: "",
  type: SERVICE_TYPE_INTERNO,
  engineerHours: "0",
  technicianHours: "0",
  financialPrice: "",
  commercialPrice: "",
  commercialWeight: "100",
  roleHours: [],
});

const moneyField = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : "";

const isValidHours = (value: string) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

const selectClass =
  "rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60";
/** Só para <input>: o seletor :read-only também casa com <select>, que nunca é editável como texto. */
const inputClass = `${selectClass} read-only:cursor-not-allowed read-only:bg-muted read-only:text-muted-foreground`;

/** Tecnologias (nomes) do equipamento como estão no formulário. */
const technologyNamesOf = (equipment: EquipmentFormValue) =>
  equipment.technologies.map((technology) => technology.name.trim()).filter(Boolean);

/** Mantém a tecnologia escolhida se ela ainda existir; com uma tecnologia só, escolhe ela. */
const reconcileTechnology = (current: string, equipment: EquipmentFormValue) => {
  const names = technologyNamesOf(equipment);
  const match = names.find((name) => name.toLowerCase() === current.trim().toLowerCase());
  if (match) return match;
  return names.length === 1 ? names[0] : "";
};

const Servicos = () => {
  const { session } = useAuth();
  const role = session?.user.role;
  /** Engenheiro e Admin: equipamento, tecnologia, prazo, horas e tipo. */
  const canOperate = canManageCatalog(role);
  /** Comercial e Admin: toda a seção de preço. */
  const canPrice = canManagePricing(role);
  const isEngineer = role === ROLES.Engenheiro;
  const isAdmin = role === ROLES.Admin;
  const { canSeePrices, money } = useCanSeePrices();
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [search, setSearch] = useState("");
  const [filterEquipmentId, setFilterEquipmentId] = useState("");
  const [filterType, setFilterType] = useState("");
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [isEquipmentListOpen, setIsEquipmentListOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingService, setEditingService] = useState<ServiceDto | null>(null);
  /** Só reenviamos a composição de horas se ela mudou: enviar [] zeraria o preço-base de serviços antigos. */
  const [roleHoursDirty, setRoleHoursDirty] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const getEquipmentName = (service: ServiceDto) =>
    service.equipmentName || equipments.find((e) => e.id === service.equipmentId)?.name || "—";

  const loadData = () => {
    setIsLoading(true);
    setErrorMessage("");

    Promise.all([getServices(), getEquipments({ includeInactive: true }), getManufacturers()])
      .then(([servicesData, equipmentsData, manufacturersData]) => {
        setServices(servicesData);
        setEquipments(equipmentsData);
        setManufacturers(manufacturersData);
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
      if (term && !`${service.label} ${service.equipmentName}`.toLowerCase().includes(term)) {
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

  const equipmentMatches = useMemo(() => {
    const term = equipmentSearch.trim().toLowerCase();
    if (!term) return equipments.filter((equipment) => equipment.isActive).slice(0, 8);
    return equipments
      .filter((equipment) =>
        `${equipment.name} ${equipment.model} ${equipment.manufacturerName ?? ""}`.toLowerCase().includes(term),
      )
      .slice(0, 8);
  }, [equipments, equipmentSearch]);

  const knownRoles = useMemo(
    () => Array.from(new Set(services.flatMap((service) => (service.roleHours ?? []).map((item) => item.role)))),
    [services],
  );

  const selectedEquipment = equipments.find((equipment) => equipment.id === form.equipmentId) ?? null;
  /** O equipamento foi alterado no formulário: ao salvar, o backend cria uma nova instância. */
  const createsNewInstance =
    canOperate &&
    selectedEquipment !== null &&
    equipmentFormSignature(form.equipment) !== equipmentFormSignature(equipmentToForm(selectedEquipment));
  const technologyOptions = technologyNamesOf(form.equipment);

  const isExterno = form.type === SERVICE_TYPE_EXTERNO;
  const wasExterno = String(Number(editingService?.type)) === SERVICE_TYPE_EXTERNO;
  /** Prazo do serviço Externo é definido pelo Engenheiro. */
  const deadlineReadOnly = !canOperate || (!isEngineer && (isExterno || wasExterno));
  /** No cadastro, o preço só vale para o Admin (o Comercial não cadastra serviço). */
  const showPricing = canPrice && (editingServiceId !== null || isAdmin);

  const pricingValid =
    !showPricing ||
    (isNonNegativeAmount(form.financialPrice) &&
      isNonNegativeAmount(form.commercialPrice) &&
      form.roleHours.every((row) => validateRoleHour(row) === null));

  const operationalValid =
    !canOperate ||
    (isEquipmentFormValid(form.equipment) &&
      Boolean(form.technologyName) &&
      form.deadlineDays !== "" &&
      isValidHours(form.engineerHours) &&
      isValidHours(form.technicianHours));

  const canSubmit = (canOperate || canPrice) && operationalValid && pricingValid && !isSubmitting;

  const setEquipmentForm = (equipment: EquipmentFormValue) =>
    setForm((current) => ({
      ...current,
      equipment,
      technologyName: reconcileTechnology(current.technologyName, equipment),
    }));

  const pickEquipment = (equipment: EquipmentDto | null) => {
    const value = equipment ? equipmentToForm(equipment) : emptyEquipmentForm();
    setForm((current) => ({
      ...current,
      equipmentId: equipment?.id ?? "",
      equipment: value,
      technologyName: reconcileTechnology("", value),
    }));
    setEquipmentSearch(equipment?.name ?? "");
    setIsEquipmentListOpen(false);
  };

  const openCreateForm = () => {
    setForm(emptyForm());
    setEquipmentSearch("");
    setEditingServiceId(null);
    setEditingService(null);
    setRoleHoursDirty(false);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const openEditForm = (service: ServiceDto) => {
    const equipment = equipments.find((item) => item.id === service.equipmentId);
    setForm({
      equipmentId: service.equipmentId,
      equipment: equipment ? equipmentToForm(equipment) : emptyEquipmentForm(),
      technologyName: service.technologyName,
      deadlineDays: String(service.deadlineDays),
      type: String(Number(service.type)),
      engineerHours: String(service.engineerHours ?? 0),
      technicianHours: String(service.technicianHours ?? 0),
      financialPrice: moneyField(service.financialPrice ?? service.price),
      commercialPrice: moneyField(service.commercialPrice ?? service.price),
      commercialWeight: moneyField(service.commercialWeight) || "100",
      roleHours: (service.roleHours ?? []).map((item) => ({
        role: item.role,
        hours: String(item.hours),
        hourlyRate: moneyField(item.hourlyRate) || "0",
      })),
    });
    setEquipmentSearch(equipment?.name ?? service.equipmentName);
    setEditingServiceId(service.id);
    setEditingService(service);
    setRoleHoursDirty(false);
    setIsFormOpen(true);
    setMessage("");
    setErrorMessage("");
  };

  const closeForm = () => {
    setForm(emptyForm());
    setEquipmentSearch("");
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

    // Quem não precifica nunca envia campos de preço: o backend mantém os valores atuais.
    const financialPrice = Number(form.financialPrice);
    const commercialPrice = Number(form.commercialPrice);
    const commercialWeight = Number(form.commercialWeight || 100);
    const pricing = showPricing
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
      const operational = canOperate
        ? await (async () => {
            const catalog = await getTechnologies().catch(() => []);
            const equipment = equipmentFormToPayload(form.equipment, catalog);
            const technology = equipment.technologies.find(
              (item) => item.name.toLowerCase() === form.technologyName.trim().toLowerCase(),
            );
            return {
              equipment,
              technologyId: technology?.technologyId ?? null,
              technologyName: technology?.name ?? form.technologyName.trim(),
              engineerHours: Number(form.engineerHours),
              technicianHours: Number(form.technicianHours),
            };
          })()
        : {};
      const base = { deadlineDays: Number(form.deadlineDays), type: Number(form.type) };

      if (editingServiceId) {
        const payload: UpdateServicePayload = { ...base, ...operational, ...pricing };
        const updated = await updateService(editingServiceId, payload);
        setServices((current) =>
          current.map((service) => (service.id === updated.id ? updated : service)),
        );
        setMessage(
          updated.equipmentId !== editingService?.equipmentId
            ? "Serviço atualizado. O equipamento alterado virou uma nova instância."
            : "Serviço atualizado com sucesso.",
        );
      } else {
        const payload: CreateServicePayload = {
          ...base,
          ...operational,
          ...pricing,
          equipmentId: form.equipmentId || null,
        };
        const created = await createService(payload);
        setServices((current) => [created, ...current]);
        setMessage("Serviço cadastrado com sucesso.");
      }

      closeForm();
      if (canOperate) {
        getEquipments({ includeInactive: true }).then(setEquipments).catch(() => undefined);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar o serviço.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (service: ServiceDto) => {
    const confirmed = window.confirm(`Excluir o serviço "${service.label}"?`);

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

  const dialogTitle = editingServiceId
    ? canOperate
      ? "Editar serviço"
      : "Preço do serviço"
    : "Novo serviço";

  return (
    <AdminLayout title="Serviços">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Serviços</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {canOperate
              ? "O Engenheiro cadastra o serviço: equipamento, tecnologia, prazo e horas. O preço fica com o Comercial."
              : "Consulte os serviços cadastrados pela engenharia e mantenha a seção de preço."}
          </p>
        </div>
        {canOperate && (
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Adicionar Serviço
        </button>
        )}
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <div className="flex items-center justify-between gap-3 pr-6">
                <DialogTitle>{dialogTitle}</DialogTitle>
                {editingServiceId && (
                  <div className="flex items-center gap-3">
                    <VersionHistoryDialog
                      entityName={VERSIONED_ENTITIES.Service}
                      entityId={editingServiceId}
                      title={editingService?.label ?? ""}
                    />
                    <AuditHistoryLink entityName={AUDIT_ENTITIES.Service} entityId={editingServiceId} />
                  </div>
                )}
              </div>
            </DialogHeader>

            {editingService && (
              <p className="mb-4 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm font-medium">
                {editingService.label}
                <NatelBadge classification={classificationOf(editingService)} className="ml-2 align-middle" />
              </p>
            )}

            <section className="space-y-4">
              <h3 className="text-sm font-semibold">Equipamento</h3>
              {canOperate && (
                <div className="relative flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground" htmlFor="service-equipment-search">
                    Buscar equipamento cadastrado
                  </label>
                  <input
                    id="service-equipment-search"
                    value={equipmentSearch}
                    autoComplete="off"
                    onFocus={() => setIsEquipmentListOpen(true)}
                    onBlur={() => setTimeout(() => setIsEquipmentListOpen(false), 150)}
                    onChange={(event) => {
                      setEquipmentSearch(event.target.value);
                      setIsEquipmentListOpen(true);
                    }}
                    placeholder="Digite nome, modelo ou fabricante"
                    className={inputClass}
                  />
                  {isEquipmentListOpen && (
                    <ul className="absolute top-full z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-popover py-1 text-sm shadow-lg">
                      {equipmentMatches.map((equipment) => (
                        <li key={equipment.id}>
                          <button
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => pickEquipment(equipment)}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent"
                          >
                            <span>
                              <span className="font-medium">{equipment.name}</span>
                              <span className="ml-2 text-xs text-muted-foreground">
                                {equipment.manufacturerName} · {equipment.model}
                              </span>
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {getEquipmentTypeLabel(equipment.type)}
                              {equipment.isAccredited ? " · Acreditado" : ""}
                              {equipment.sourceEquipmentId ? " · Instância" : ""}
                            </span>
                          </button>
                        </li>
                      ))}
                      {equipmentMatches.length === 0 && (
                        <li className="px-3 py-2 text-muted-foreground">Nenhum equipamento encontrado.</li>
                      )}
                      <li className="border-t border-border">
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => pickEquipment(null)}
                          className="w-full px-3 py-2 text-left font-medium hover:bg-accent"
                        >
                          + Cadastrar equipamento novo
                        </button>
                      </li>
                    </ul>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    {form.equipmentId
                      ? "Os campos abaixo vêm do equipamento escolhido. Se você alterar algum, será criada uma nova instância do equipamento só para este serviço."
                      : "Sem equipamento escolhido: preencha os campos abaixo para cadastrar um equipamento novo."}
                  </p>
                </div>
              )}

              {createsNewInstance && (
                <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Você alterou o equipamento. Ao salvar, será criada uma nova instância de "{selectedEquipment?.name}"
                  para este serviço. O equipamento original e os outros serviços não mudam.
                </p>
              )}

              {canOperate ? (
                <EquipmentFields
                  value={form.equipment}
                  onChange={setEquipmentForm}
                  manufacturers={manufacturers}
                  readOnly={false}
                  showActive={false}
                  idPrefix="service-equipment"
                />
              ) : (
                <details className="rounded-lg border border-border px-4 py-3">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    Ver dados do equipamento (somente leitura)
                  </summary>
                  <div className="mt-4">
                    <EquipmentFields
                      value={form.equipment}
                      onChange={setEquipmentForm}
                      manufacturers={manufacturers}
                      readOnly
                      showActive={false}
                      idPrefix="service-equipment"
                    />
                  </div>
                </details>
              )}
            </section>

            <section className="mt-6 space-y-4 border-t border-border pt-5">
              <h3 className="text-sm font-semibold">Serviço</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground" htmlFor="service-technology">
                    Tecnologia
                  </label>
                  <select
                    id="service-technology"
                    value={form.technologyName}
                    disabled={!canOperate}
                    onChange={(event) => setForm((current) => ({ ...current, technologyName: event.target.value }))}
                    className={selectClass}
                  >
                    <option value="">Selecione a tecnologia</option>
                    {technologyOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    {!canOperate && form.technologyName && !technologyOptions.includes(form.technologyName) && (
                      <option value={form.technologyName}>{form.technologyName}</option>
                    )}
                  </select>
                  <p className="text-[11px] text-muted-foreground">Somente as tecnologias deste equipamento.</p>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground" htmlFor="service-type">Tipo</label>
                  <select
                    id="service-type"
                    value={form.type}
                    onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
                    disabled={!canOperate}
                    className={selectClass}
                  >
                    <option value={SERVICE_TYPE_INTERNO}>Interno</option>
                    <option value={SERVICE_TYPE_EXTERNO} disabled={!isEngineer && !wasExterno}>
                      Externo
                    </option>
                  </select>
                  {canOperate && !isEngineer && (
                    <p className="text-[11px] text-muted-foreground">
                      Serviço Externo é cadastrado apenas pelo Engenheiro.
                    </p>
                  )}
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
                    className={inputClass}
                  />
                  {canOperate && deadlineReadOnly && (
                    <p className="text-[11px] text-muted-foreground">
                      Serviço Externo: o prazo é definido pelo Engenheiro.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="service-engineer-hours">
                      Horas engenheiro
                    </label>
                    <input
                      id="service-engineer-hours"
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.engineerHours}
                      readOnly={!canOperate}
                      onChange={(event) => setForm((current) => ({ ...current, engineerHours: event.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="service-technician-hours">
                      Horas técnico
                    </label>
                    <input
                      id="service-technician-hours"
                      type="number"
                      min="0"
                      step="0.5"
                      value={form.technicianHours}
                      readOnly={!canOperate}
                      onChange={(event) => setForm((current) => ({ ...current, technicianHours: event.target.value }))}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </section>

            {showPricing && (
              <ServicePricingSection
                value={form}
                onChange={(patch) => {
                  if (patch.roleHours) setRoleHoursDirty(true);
                  setForm((current) => ({ ...current, ...patch }));
                }}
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
                <th className="px-6 py-4">Serviço</th>
                <th className="px-6 py-4">Equipamento</th>
                {canSeePrices && <th className="px-6 py-4">Preço final</th>}
                {canSeePrices && <th className="px-6 py-4">Preço-base</th>}
                <th className="px-6 py-4">Horas (eng. / téc.)</th>
                <th className="px-6 py-4">Prazo</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={canSeePrices ? 8 : 6}>
                    Carregando serviços...
                  </td>
                </tr>
              )}

              {!isLoading && filteredServices.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={canSeePrices ? 8 : 6}>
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
                      {service.label}
                      <NatelBadge classification={classificationOf(service)} compact={false} className="ml-2 align-middle" />
                      {service.version ? (
                        <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          v{service.version}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {getEquipmentName(service)}
                      <span className="block text-xs">{getEquipmentTypeLabel(service.equipmentType)}</span>
                    </td>
                    {canSeePrices && (
                      <td className="px-6 py-4 text-muted-foreground">
                        {money(service.price) ?? ""}
                      </td>
                    )}
                    {canSeePrices && (
                      <td className="px-6 py-4 text-muted-foreground">
                        {(service.roleHours ?? []).length > 0 ? money(service.basePrice) ?? "" : "—"}
                      </td>
                    )}
                    <td className="px-6 py-4 text-muted-foreground">
                      {service.engineerHours || service.technicianHours
                        ? `${formatHours(service.engineerHours)} / ${formatHours(service.technicianHours)}`
                        : "—"}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {service.deadlineDays} {service.deadlineDays === 1 ? "dia" : "dias"}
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
                          title={service.label}
                          iconOnly
                        />
                        <button
                          type="button"
                          onClick={() => openEditForm(service)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          aria-label={canOperate ? "Editar serviço" : canPrice ? "Editar preço do serviço" : "Ver serviço"}
                          title={canOperate ? "Editar" : canPrice ? "Editar preço" : "Ver"}
                        >
                          {canOperate || canPrice ? <Pencil className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        {canOperate && (
                          <button
                            type="button"
                            onClick={() => handleDelete(service)}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Excluir serviço"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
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
