import { useMemo, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { EquipmentDto, getEquipmentTypeLabel, getServiceTypeLabel, ServiceDto } from "@/lib/catalog";
import FormCombobox from "@/components/FormCombobox";
import NatelBadge from "@/components/proposal/NatelBadge";
import NatelPreviewPanel from "@/components/proposal/NatelPreviewPanel";
import { classificationOf, resolveProposalClassification } from "@/lib/natel";
import {
  createEmptyDraftItem,
  DraftProposalItem,
  draftItemSubtotal,
  findDuplicateKeys,
} from "@/lib/proposal-draft";

interface ProposalItemsBuilderProps {
  items: DraftProposalItem[];
  onChange: (items: DraftProposalItem[]) => void;
  equipments: EquipmentDto[];
  services: ServiceDto[];
  disabled?: boolean;
}


const SERVICE_TYPE_EXTERNO = 2;
const UNPRICED_EXTERNAL_MESSAGE =
  "serviço Externo ainda sem preço. Peça ao Comercial para precificá-lo em Serviços antes de incluir na proposta.";

/** Externo nasce sem preço (cadastrado pelo Engenheiro) até o Comercial precificar. */
const isUnpricedExternal = (service: { type?: number | string; price?: number | null }) =>
  Number(service.type) === SERVICE_TYPE_EXTERNO && typeof service.price === "number" && service.price <= 0;

const fieldClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Opções do seletor de equipamento. Instâncias criadas no serviço podem repetir o nome do
 * original, então nomes repetidos levam o modelo no rótulo e a descrição diz o tipo e a origem.
 */
const equipmentOptions = (equipments: EquipmentDto[], selectedId: string) => {
  const visible = equipments.filter((option) => option.isActive || option.id === selectedId);
  const nameCount = new Map<string, number>();
  visible.forEach((option) => {
    const key = option.name.trim().toLowerCase();
    nameCount.set(key, (nameCount.get(key) ?? 0) + 1);
  });
  return visible.map((option) => {
    const repeated = (nameCount.get(option.name.trim().toLowerCase()) ?? 0) > 1;
    const source = option.sourceEquipmentId
      ? equipments.find((candidate) => candidate.id === option.sourceEquipmentId)
      : undefined;
    return {
      value: option.id,
      label: `${option.name}${repeated && option.model ? ` (${option.model})` : ""}${!option.isActive ? " (inativo)" : ""}`,
      description: [
        option.model,
        option.manufacturerName,
        getEquipmentTypeLabel(option.type),
        option.isAccredited ? "Acreditado" : "",
        option.sourceEquipmentId ? `instância de ${source ? `${source.name} ${source.model}`.trim() : "outro equipamento"}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      keywords: [option.model, option.manufacturerName ?? ""],
    };
  });
};

const ProposalItemsBuilder = ({
  items,
  onChange,
  equipments,
  services,
  disabled = false,
}: ProposalItemsBuilderProps) => {
  const { canSeePrices, money } = useCanSeePrices();

  const equipmentById = useMemo(
    () => new Map(equipments.map((equipment) => [equipment.id, equipment])),
    [equipments],
  );
  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services],
  );
  const duplicateKeys = useMemo(() => findDuplicateKeys(items), [items]);
  /** Item em que a última tentativa de incluir um serviço foi bloqueada (Externo sem preço). */
  const [natelBlock, setNatelBlock] = useState<{ itemKey: string; message: string } | null>(null);

  const selectedServiceIds = useMemo(
    () => Array.from(new Set(items.flatMap((item) => item.serviceIds))),
    [items],
  );
  const proposalClassification = useMemo(
    () =>
      resolveProposalClassification(
        selectedServiceIds.map((id) => serviceById.get(id)).filter((service): service is ServiceDto => !!service),
      ),
    [selectedServiceIds, serviceById],
  );

  const updateItem = (key: string, patch: Partial<DraftProposalItem>) => {
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const removeItem = (key: string) => onChange(items.filter((item) => item.key !== key));

  const addItem = () => onChange([...items, createEmptyDraftItem()]);

  const handleEquipmentChange = (item: DraftProposalItem, equipmentId: string) => {
    const equipment = equipmentById.get(equipmentId);
    const technologies = equipment?.technologies ?? [];
    setNatelBlock(null);
    updateItem(item.key, {
      equipmentId,
      technologyId: technologies.length === 1 ? technologies[0].id : "",
      serviceIds: [],
    });
  };

  const toggleService = (item: DraftProposalItem, serviceId: string) => {
    const service = serviceById.get(serviceId);
    const isAdding = !item.serviceIds.includes(serviceId);
    if (isAdding && service && isUnpricedExternal(service)) {
      setNatelBlock({ itemKey: item.key, message: `"${service.label}": ${UNPRICED_EXTERNAL_MESSAGE}` });
      return;
    }
    setNatelBlock(null);
    updateItem(item.key, {
      serviceIds: item.serviceIds.includes(serviceId)
        ? item.serviceIds.filter((id) => id !== serviceId)
        : [...item.serviceIds, serviceId],
    });
  };

  return (
    <div className="space-y-4">
      {proposalClassification !== null && (
        <NatelPreviewPanel classification={proposalClassification} serviceIds={selectedServiceIds} />
      )}

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          Nenhum item adicionado. Clique em "Adicionar item" para escolher um equipamento.
        </p>
      )}

      {items.map((item, index) => {
        const equipment = equipmentById.get(item.equipmentId);
        const technologies = equipment?.technologies ?? [];
        const selectedTechnology = technologies.find((technology) => technology.id === item.technologyId);
        // Cada serviço atende uma tecnologia do equipamento: mostra só os da tecnologia escolhida.
        const equipmentServices = services.filter(
          (service) =>
            service.equipmentId === item.equipmentId &&
            (!selectedTechnology?.technologyId ||
              !service.technologyId ||
              service.technologyId === selectedTechnology.technologyId),
        );
        const isDuplicate = duplicateKeys.has(item.key);
        const subtotal = canSeePrices ? draftItemSubtotal(item, serviceById) : null;

        return (
          <div
            key={item.key}
            className={`rounded-xl border bg-card p-5 ${
              isDuplicate ? "border-red-300" : "border-border"
            }`}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-heading text-sm font-semibold">Item {index + 1}</h3>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeItem(item.key)}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                aria-label={`Remover item ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Equipamento
                </label>
                <FormCombobox
                  size="sm"
                  value={item.equipmentId}
                  disabled={disabled}
                  onChange={(value) => handleEquipmentChange(item, value)}
                  placeholder="Selecione um equipamento"
                  searchPlaceholder="Buscar por nome, modelo ou fabricante..."
                  emptyText="Nenhum equipamento encontrado."
                  options={equipmentOptions(equipments, item.equipmentId)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Tecnologia
                </label>
                <select
                  value={item.technologyId}
                  disabled={disabled || !equipment}
                  onChange={(event) => updateItem(item.key, { technologyId: event.target.value, serviceIds: [] })}
                  className={fieldClass}
                >
                  <option value="">
                    {equipment ? "Selecione a tecnologia" : "Escolha o equipamento primeiro"}
                  </option>
                  {technologies.map((technology) => (
                    <option key={technology.id} value={technology.id}>
                      {technology.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Quantidade de equipamentos
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  disabled={disabled}
                  value={item.equipmentQuantity}
                  onChange={(event) =>
                    updateItem(item.key, { equipmentQuantity: event.target.value })
                  }
                  className={fieldClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Quantidade de amostras
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  disabled={disabled}
                  value={item.sampleQuantity}
                  onChange={(event) => updateItem(item.key, { sampleQuantity: event.target.value })}
                  className={fieldClass}
                />
              </div>
            </div>

            {isDuplicate && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                Este equipamento já foi adicionado com esta tecnologia. Para repetir o equipamento,
                escolha outra tecnologia.
              </p>
            )}

            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Serviços</p>
              {!equipment && (
                <p className="text-xs text-muted-foreground">
                  Selecione o equipamento para ver os serviços disponíveis.
                </p>
              )}
              {equipment && equipmentServices.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhum serviço cadastrado para este equipamento{selectedTechnology ? " nesta tecnologia" : ""}.
                </p>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {equipmentServices.map((service) => {
                  const isSelected = item.serviceIds.includes(service.id);
                  const price = money(service.price);
                  const unpriced = !isSelected && isUnpricedExternal(service);
                  const incompatible = unpriced;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleService(item, service.id)}
                      aria-disabled={incompatible}
                      title={unpriced ? UNPRICED_EXTERNAL_MESSAGE : undefined}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                        isSelected
                          ? "border-foreground bg-accent/50"
                          : incompatible
                            ? "cursor-not-allowed border-dashed border-border opacity-50"
                            : "border-border hover:border-muted-foreground/50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isSelected ? "border-foreground bg-foreground" : "border-muted-foreground/40"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 text-background" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium">{service.label}</span>
                          {unpriced ? (
                            <span className="shrink-0 text-xs font-semibold text-amber-600">Aguardando preço</span>
                          ) : (
                            price && <span className="shrink-0 text-xs font-semibold">{price}</span>
                          )}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {getServiceTypeLabel(service.type)} - {service.deadlineDays} dias
                          <NatelBadge classification={classificationOf(service)} />
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {natelBlock?.itemKey === item.key && (
              <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                {natelBlock.message}
              </p>
            )}

            {canSeePrices && subtotal !== null && item.serviceIds.length > 0 && (
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
                <span className="text-muted-foreground">
                  Subtotal (serviços × {item.equipmentQuantity} equip.)
                </span>
                <span className="font-semibold">{money(subtotal)}</span>
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        disabled={disabled}
        onClick={addItem}
        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
        Adicionar item
      </button>
    </div>
  );
};

export default ProposalItemsBuilder;
