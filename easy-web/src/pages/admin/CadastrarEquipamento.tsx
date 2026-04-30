import { useEffect, useState } from "react";
import { ArrowLeft, Info, Plus, Save, Trash2, Wrench, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import {
  createEquipment,
  createManufacturer,
  createService,
  deleteManufacturer,
  deleteService,
  EquipmentDto,
  getEquipment,
  getManufacturers,
  getServices,
  getServiceTypeLabel,
  ManufacturerDto,
  ServiceDto,
  updateEquipment,
  updateManufacturer,
  updateService,
} from "@/lib/catalog";

const emptyServiceForm = {
  description: "",
  price: "",
  deadlineDays: "",
  type: "1",
};

const CadastrarEquipamento = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const [name, setName] = useState("");
  const [manufacturerId, setManufacturerId] = useState("");
  const [model, setModel] = useState("");
  const [requirement, setRequirement] = useState("");
  const [scope, setScope] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [serviceForm, setServiceForm] = useState(emptyServiceForm);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [newManufacturerName, setNewManufacturerName] = useState("");
  const [manufacturerNameDraft, setManufacturerNameDraft] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingManufacturer, setIsCreatingManufacturer] = useState(false);
  const [isUpdatingManufacturer, setIsUpdatingManufacturer] = useState(false);
  const [isDeletingManufacturer, setIsDeletingManufacturer] = useState(false);
  const [deletingServiceId, setDeletingServiceId] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);

      try {
        const manufacturerItems = await getManufacturers();

        if (!isMounted) {
          return;
        }

        setManufacturers(manufacturerItems);

        if (id) {
          const [equipment, serviceItems] = await Promise.all([
            getEquipment(id),
            getServices({ equipmentId: id }),
          ]);

          if (!isMounted) {
            return;
          }

          setName(equipment.name);
          setManufacturerId(equipment.manufacturerId);
          setManufacturerNameDraft(
            manufacturerItems.find((manufacturer) => manufacturer.id === equipment.manufacturerId)
              ?.name ?? "",
          );
          setModel(equipment.model);
          setRequirement(equipment.requirement);
          setScope(equipment.scope);
          setIsActive(equipment.isActive);
          setServices(serviceItems);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Nao foi possivel carregar os dados.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const hasService =
    serviceForm.description.trim() || serviceForm.price.trim() || serviceForm.deadlineDays.trim();
  const canSubmit =
    name.trim() && manufacturerId && model.trim() && requirement.trim() && scope.trim();
  const selectedManufacturer = manufacturers.find(
    (manufacturer) => manufacturer.id === manufacturerId,
  );

  const resetEquipmentForm = () => {
    setName("");
    setManufacturerId("");
    setModel("");
    setRequirement("");
    setScope("");
    setIsActive(true);
  };

  const resetServiceForm = () => {
    setServiceForm(emptyServiceForm);
    setEditingServiceId(null);
  };

  const handleCreateManufacturer = async () => {
    setMessage("");
    setErrorMessage("");

    if (!newManufacturerName.trim()) {
      return;
    }

    setIsCreatingManufacturer(true);

    try {
      const created = await createManufacturer({ name: newManufacturerName.trim() });
      setManufacturers((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
      setManufacturerId(created.id);
      setManufacturerNameDraft(created.name);
      setNewManufacturerName("");
      setMessage("Fabricante cadastrado com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel cadastrar o fabricante.",
      );
    } finally {
      setIsCreatingManufacturer(false);
    }
  };

  const handleUpdateManufacturer = async () => {
    setMessage("");
    setErrorMessage("");

    if (!manufacturerId || !manufacturerNameDraft.trim()) {
      return;
    }

    setIsUpdatingManufacturer(true);

    try {
      const updated = await updateManufacturer(manufacturerId, {
        name: manufacturerNameDraft.trim(),
      });
      setManufacturers((current) =>
        current
          .map((manufacturer) => (manufacturer.id === updated.id ? updated : manufacturer))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setMessage("Fabricante atualizado com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel atualizar o fabricante.",
      );
    } finally {
      setIsUpdatingManufacturer(false);
    }
  };

  const handleDeleteManufacturer = async () => {
    if (!selectedManufacturer) {
      return;
    }

    const confirmed = window.confirm(`Excluir o fabricante ${selectedManufacturer.name}?`);

    if (!confirmed) {
      return;
    }

    setIsDeletingManufacturer(true);
    setMessage("");
    setErrorMessage("");

    try {
      await deleteManufacturer(selectedManufacturer.id);
      setManufacturers((current) =>
        current.filter((manufacturer) => manufacturer.id !== selectedManufacturer.id),
      );
      setManufacturerId("");
      setManufacturerNameDraft("");
      setMessage("Fabricante excluido com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel excluir o fabricante.",
      );
    } finally {
      setIsDeletingManufacturer(false);
    }
  };

  const validateServiceForm = () => {
    if (!hasService && !editingServiceId) {
      return null;
    }

    if (
      !serviceForm.description.trim() ||
      serviceForm.price === "" ||
      serviceForm.deadlineDays === ""
    ) {
      return "Preencha todos os campos do servico.";
    }

    const price = Number(serviceForm.price);
    const deadlineDays = Number(serviceForm.deadlineDays);
    const type = Number(serviceForm.type);

    if (Number.isNaN(price) || price < 0) {
      return "Informe um preco valido para o servico.";
    }

    if (Number.isNaN(deadlineDays) || deadlineDays < 0) {
      return "Informe um prazo valido para o servico.";
    }

    if (![1, 2].includes(type)) {
      return "Selecione um tipo de servico valido.";
    }

    return null;
  };

  const saveService = async (equipment: EquipmentDto) => {
    const validationError = validateServiceForm();

    if (validationError) {
      throw new Error(validationError);
    }

    if (!hasService && !editingServiceId) {
      return;
    }

    const payload = {
      description: serviceForm.description.trim(),
      price: Number(serviceForm.price),
      deadlineDays: Number(serviceForm.deadlineDays),
      type: Number(serviceForm.type),
    };

    if (editingServiceId) {
      const updated = await updateService(editingServiceId, payload);
      setServices((current) =>
        current.map((service) => (service.id === updated.id ? updated : service)),
      );
    } else {
      const created = await createService({
        equipmentId: equipment.id,
        ...payload,
      });
      setServices((current) => [created, ...current]);
    }

    resetServiceForm();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha os dados obrigatorios do equipamento.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        manufacturerId,
        model: model.trim(),
        requirement: requirement.trim(),
        scope: scope.trim(),
        isActive,
      };

      const equipment =
        isEditing && id ? await updateEquipment(id, payload) : await createEquipment(payload);

      await saveService(equipment);

      setMessage(
        editingServiceId
          ? "Equipamento e servico atualizados com sucesso."
          : hasService
            ? "Equipamento e servico salvos com sucesso."
            : "Equipamento salvo com sucesso.",
      );

      if (!isEditing) {
        resetEquipmentForm();
        setServices([]);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel salvar o equipamento.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditService = (service: ServiceDto) => {
    setEditingServiceId(service.id);
    setServiceForm({
      description: service.description,
      price: String(service.price),
      deadlineDays: String(service.deadlineDays),
      type: String(service.type),
    });
    setMessage("");
    setErrorMessage("");
  };

  const handleDeleteService = async (service: ServiceDto) => {
    const confirmed = window.confirm(`Excluir o servico ${service.description}?`);

    if (!confirmed) {
      return;
    }

    setDeletingServiceId(service.id);
    setMessage("");
    setErrorMessage("");

    try {
      await deleteService(service.id);
      setServices((current) => current.filter((item) => item.id !== service.id));
      if (editingServiceId === service.id) {
        resetServiceForm();
      }
      setMessage("Servico excluido com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel excluir o servico.",
      );
    } finally {
      setDeletingServiceId("");
    }
  };

  return (
    <AdminLayout title={isEditing ? "Editar Equipamento" : "Cadastro de Equipamentos"}>
      <button
        type="button"
        onClick={() => navigate("/admin/equipamentos")}
        className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para equipamentos
      </button>

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {isEditing ? "Editar Equipamento" : "Cadastrar Novo Equipamento"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use fabricantes e servicos cadastrados no backend.
        </p>
      </div>

      {message && (
        <p className="mx-auto mb-5 max-w-3xl rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {errorMessage && (
        <p className="mx-auto mb-5 max-w-3xl rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <p className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando equipamento...
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-6 lg:p-8"
        >
          <h2 className="mb-1 font-heading text-base font-semibold">Informacoes Gerais</h2>
          <p className="mb-6 text-xs text-muted-foreground">
            O campo Requirement possui limite de 40 caracteres no backend.
          </p>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nome do Equipamento</label>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex: Servidor de Dados R740"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Fabricante</label>
                <select
                  value={manufacturerId}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    setManufacturerId(nextId);
                    setManufacturerNameDraft(
                      manufacturers.find((manufacturer) => manufacturer.id === nextId)?.name ?? "",
                    );
                  }}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                >
                  <option value="">Selecione um fabricante</option>
                  {manufacturers.map((manufacturer) => (
                    <option key={manufacturer.id} value={manufacturer.id}>
                      {manufacturer.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Modelo</label>
                <input
                  type="text"
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  placeholder="Ex: PowerEdge R740"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-background p-3 sm:grid-cols-[1fr_auto]">
              <input
                type="text"
                value={newManufacturerName}
                onChange={(event) => setNewManufacturerName(event.target.value)}
                placeholder="Novo fabricante"
                className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
              <button
                type="button"
                disabled={!newManufacturerName.trim() || isCreatingManufacturer}
                onClick={handleCreateManufacturer}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                {isCreatingManufacturer ? "Salvando..." : "Criar fabricante"}
              </button>
            </div>

            {selectedManufacturer && (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-background p-3 sm:grid-cols-[1fr_auto_auto]">
                <input
                  type="text"
                  value={manufacturerNameDraft}
                  onChange={(event) => setManufacturerNameDraft(event.target.value)}
                  placeholder="Nome do fabricante selecionado"
                  className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                />
                <button
                  type="button"
                  disabled={
                    !manufacturerNameDraft.trim() ||
                    manufacturerNameDraft.trim() === selectedManufacturer.name ||
                    isUpdatingManufacturer
                  }
                  onClick={handleUpdateManufacturer}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Save className="h-4 w-4" />
                  {isUpdatingManufacturer ? "Salvando..." : "Renomear"}
                </button>
                <button
                  type="button"
                  disabled={isDeletingManufacturer}
                  onClick={handleDeleteManufacturer}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-destructive px-4 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  {isDeletingManufacturer ? "Excluindo..." : "Excluir"}
                </button>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium">Requirement</label>
              <textarea
                rows={2}
                maxLength={40}
                value={requirement}
                onChange={(event) => setRequirement(event.target.value)}
                placeholder="Requisitos tecnicos"
                className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Scope</label>
              <textarea
                rows={3}
                value={scope}
                onChange={(event) => setScope(event.target.value)}
                placeholder="Escopo de uso ou atendimento"
                className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Equipamento ativo
            </label>
          </div>

          <h2 className="mb-1 mt-8 font-heading text-base font-semibold">
            {editingServiceId ? "Editar servico" : "Servico"}
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Opcional no cadastro. Em edicao, selecione um servico abaixo para atualizar.
          </p>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Descricao</label>
              <input
                type="text"
                value={serviceForm.description}
                onChange={(event) =>
                  setServiceForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Ex: Instalacao e setup inicial"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Preco</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={serviceForm.price}
                  onChange={(event) =>
                    setServiceForm((current) => ({ ...current, price: event.target.value }))
                  }
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Prazo</label>
                <input
                  type="number"
                  min="0"
                  value={serviceForm.deadlineDays}
                  onChange={(event) =>
                    setServiceForm((current) => ({
                      ...current,
                      deadlineDays: event.target.value,
                    }))
                  }
                  placeholder="Dias"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Tipo</label>
                <select
                  value={serviceForm.type}
                  onChange={(event) =>
                    setServiceForm((current) => ({ ...current, type: event.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                >
                  <option value="1">Interno</option>
                  <option value="2">Externo</option>
                </select>
              </div>
            </div>
          </div>

          {editingServiceId && (
            <button
              type="button"
              onClick={resetServiceForm}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
              Cancelar edicao do servico
            </button>
          )}

          {isEditing && (
            <div className="mt-8 rounded-lg border border-border">
              <div className="border-b border-border px-4 py-3">
                <h3 className="font-heading text-sm font-semibold">Servicos cadastrados</h3>
              </div>
              <div className="divide-y divide-border">
                {services.length === 0 && (
                  <p className="px-4 py-5 text-sm text-muted-foreground">
                    Nenhum servico cadastrado para este equipamento.
                  </p>
                )}
                {services.map((service) => (
                  <div key={service.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold">{service.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {getServiceTypeLabel(service.type)} - {service.deadlineDays} dias -{" "}
                        {service.price.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditService(service)}
                        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:bg-accent"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={deletingServiceId === service.id}
                        onClick={() => handleDeleteService(service)}
                        className="inline-flex items-center gap-2 rounded-lg border border-destructive px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/equipamentos")}
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Salvando..." : "Salvar Equipamento"}
            </button>
          </div>
        </form>
      )}

      <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-semibold text-blue-800">Contrato do backend</p>
          <p className="text-xs text-blue-700">
            Exclusoes de fabricantes, equipamentos e servicos podem ser bloqueadas quando ja
            existem vinculos cadastrados no backend.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CadastrarEquipamento;
