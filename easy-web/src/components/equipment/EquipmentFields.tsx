import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";
import {
  CreateEquipmentPayload,
  EQUIPMENT_TYPE,
  EQUIPMENT_TYPE_LABELS,
  EquipmentDto,
  getManufacturerModels,
  getTechnologies,
  ManufacturerDto,
  ManufacturerModelDto,
  normalizeEquipmentType,
  TechnologyDto,
} from "@/lib/catalog";

export interface TechnologyDraft {
  key: string;
  technologyId?: string | null;
  name: string;
  scope: string;
}

export interface EquipmentFormValue {
  name: string;
  manufacturerId: string;
  model: string;
  type: number;
  isAccredited: boolean;
  isActive: boolean;
  technologies: TechnologyDraft[];
}

let technologyCounter = 0;
export const newTechnologyDraft = (partial: Partial<TechnologyDraft> = {}): TechnologyDraft => {
  technologyCounter += 1;
  return { key: `tech-${technologyCounter}`, name: "", scope: "", ...partial };
};

export const emptyEquipmentForm = (): EquipmentFormValue => ({
  name: "",
  manufacturerId: "",
  model: "",
  type: EQUIPMENT_TYPE.Ensaio,
  isAccredited: false,
  isActive: true,
  technologies: [newTechnologyDraft()],
});

export const equipmentToForm = (equipment: EquipmentDto): EquipmentFormValue => ({
  name: equipment.name,
  manufacturerId: equipment.manufacturerId,
  model: equipment.model,
  type: normalizeEquipmentType(equipment.type),
  isAccredited: Boolean(equipment.isAccredited),
  isActive: equipment.isActive,
  technologies: equipment.technologies.map((technology) =>
    newTechnologyDraft({
      technologyId: technology.technologyId,
      name: technology.name,
      scope: technology.scope ?? "",
    }),
  ),
});

const isBlankHtml = (value: string) => value.replace(/<[^>]*>|&nbsp;/g, "").trim() === "";

/** Assinatura usada para saber se o formulário mudou (ignora as chaves internas). */
export const equipmentFormSignature = (value: EquipmentFormValue) =>
  JSON.stringify({
    ...value,
    name: value.name.trim(),
    model: value.model.trim(),
    technologies: value.technologies.map((technology) => ({
      name: technology.name.trim().toLowerCase(),
      scope: isBlankHtml(technology.scope) ? "" : technology.scope.trim(),
    })),
  });

export const equipmentFormToPayload = (
  value: EquipmentFormValue,
  catalog: TechnologyDto[] = [],
): CreateEquipmentPayload => ({
  name: value.name.trim(),
  manufacturerId: value.manufacturerId,
  model: value.model.trim(),
  type: value.type,
  isAccredited: value.isAccredited,
  isActive: value.isActive,
  technologies: value.technologies.map((technology) => {
    const name = technology.name.trim();
    const fromCatalog = catalog.find((item) => item.name.toLowerCase() === name.toLowerCase());
    return {
      technologyId: fromCatalog?.id ?? technology.technologyId ?? null,
      name: fromCatalog?.name ?? name,
      scope: isBlankHtml(technology.scope) ? "" : technology.scope.trim(),
    };
  }),
});

export const hasDuplicateTechnology = (value: EquipmentFormValue) => {
  const names = value.technologies.map((technology) => technology.name.trim().toLowerCase());
  return names.some((name, index) => name && names.indexOf(name) !== index);
};

export const isEquipmentFormValid = (value: EquipmentFormValue) =>
  Boolean(value.name.trim()) &&
  Boolean(value.manufacturerId) &&
  Boolean(value.model.trim()) &&
  value.technologies.length > 0 &&
  value.technologies.every((technology) => technology.name.trim()) &&
  !hasDuplicateTechnology(value);

const inputClass =
  "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-70";

interface EquipmentFieldsProps {
  value: EquipmentFormValue;
  onChange: (value: EquipmentFormValue) => void;
  manufacturers: ManufacturerDto[];
  readOnly?: boolean;
  /** Mostra o campo "Equipamento ativo" (a tela de serviço não precisa). */
  showActive?: boolean;
  /** Prefixo para os ids dos datalists, quando houver mais de um formulário na tela. */
  idPrefix?: string;
}

/** Campos do equipamento, usados no cadastro de equipamento e no formulário do serviço. */
const EquipmentFields = ({
  value,
  onChange,
  manufacturers,
  readOnly = false,
  showActive = true,
  idPrefix = "equipment",
}: EquipmentFieldsProps) => {
  const [models, setModels] = useState<ManufacturerModelDto[]>([]);
  const [technologyCatalog, setTechnologyCatalog] = useState<TechnologyDto[]>([]);

  useEffect(() => {
    if (readOnly) return;
    let active = true;
    getTechnologies()
      .then((items) => active && setTechnologyCatalog(items))
      .catch(() => active && setTechnologyCatalog([]));
    return () => {
      active = false;
    };
  }, [readOnly]);

  useEffect(() => {
    if (readOnly || !value.manufacturerId) {
      setModels([]);
      return;
    }
    let active = true;
    getManufacturerModels(value.manufacturerId)
      .then((items) => active && setModels(items))
      .catch(() => active && setModels([]));
    return () => {
      active = false;
    };
  }, [readOnly, value.manufacturerId]);

  const set = (patch: Partial<EquipmentFormValue>) => onChange({ ...value, ...patch });
  const updateTechnology = (key: string, patch: Partial<TechnologyDraft>) =>
    set({
      technologies: value.technologies.map((technology) =>
        technology.key === key ? { ...technology, ...patch } : technology,
      ),
    });

  const modelListId = `${idPrefix}-models`;
  const technologyListId = `${idPrefix}-technologies`;
  const duplicate = hasDuplicateTechnology(value);

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-medium">Nome do Equipamento</label>
        <input
          type="text"
          value={value.name}
          disabled={readOnly}
          onChange={(event) => set({ name: event.target.value })}
          placeholder="Ex: Roteador Wi-Fi AX3000"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Fabricante</label>
          <select
            value={value.manufacturerId}
            disabled={readOnly}
            onChange={(event) => set({ manufacturerId: event.target.value })}
            className={inputClass}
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
            list={modelListId}
            value={value.model}
            disabled={readOnly}
            onChange={(event) => set({ model: event.target.value })}
            placeholder={value.manufacturerId ? "Digite ou escolha um modelo" : "Escolha o fabricante primeiro"}
            className={inputClass}
          />
          <datalist id={modelListId}>
            {models.map((model) => (
              <option key={model.id} value={model.name} />
            ))}
          </datalist>
          {!readOnly && value.manufacturerId && (
            <p className="mt-1 text-xs text-muted-foreground">
              Modelo novo é salvo no fabricante e passa a aparecer nas sugestões.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Tipo</label>
          <select
            value={value.type}
            disabled={readOnly}
            onChange={(event) => set({ type: Number(event.target.value) })}
            className={inputClass}
          >
            {Object.entries(EQUIPMENT_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2.5 self-end pb-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={value.isAccredited}
            disabled={readOnly}
            onChange={(event) => set({ isAccredited: event.target.checked })}
            className="h-4 w-4 rounded border-border"
          />
          Acreditado (gera o selo Anatel na proposta)
        </label>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label className="block text-sm font-medium">Tecnologias</label>
          {!readOnly && (
            <button
              type="button"
              onClick={() => set({ technologies: [...value.technologies, newTechnologyDraft()] })}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar tecnologia
            </button>
          )}
        </div>
        {!readOnly && (
          <p className="mb-3 text-xs text-muted-foreground">
            Escolha do catálogo ou digite uma nova (ela é salva no catálogo). Cada tecnologia tem o seu
            escopo, que aparece na proposta.
          </p>
        )}
        <datalist id={technologyListId}>
          {technologyCatalog.map((technology) => (
            <option key={technology.id} value={technology.name} />
          ))}
        </datalist>
        <div className="space-y-4">
          {value.technologies.map((technology, index) => (
            <div key={technology.key} className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center gap-3">
                <input
                  type="text"
                  list={technologyListId}
                  value={technology.name}
                  disabled={readOnly}
                  onChange={(event) =>
                    updateTechnology(technology.key, { name: event.target.value, technologyId: null })
                  }
                  placeholder={`Tecnologia ${index + 1} (ex: Wi-Fi 6)`}
                  className={inputClass}
                />
                {!readOnly && (
                  <button
                    type="button"
                    disabled={value.technologies.length <= 1}
                    onClick={() =>
                      set({ technologies: value.technologies.filter((item) => item.key !== technology.key) })
                    }
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Remover tecnologia"
                    title={
                      value.technologies.length <= 1 ? "O equipamento precisa de ao menos uma tecnologia" : "Remover"
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              {readOnly ? (
                technology.scope && !isBlankHtml(technology.scope) ? (
                  <div
                    className="prose prose-sm max-w-none text-sm text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: technology.scope }}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">Sem escopo descrito.</p>
                )
              ) : (
                <RichTextEditor
                  value={technology.scope}
                  onChange={(scope) => updateTechnology(technology.key, { scope })}
                  placeholder="Escopo desta tecnologia: o que é ensaiado ou calibrado, normas e características."
                />
              )}
            </div>
          ))}
        </div>
        {duplicate && (
          <p className="mt-2 text-xs text-red-600">Cada tecnologia do equipamento precisa ter um nome diferente.</p>
        )}
      </div>

      {showActive && (
        <label className="flex items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={value.isActive}
            disabled={readOnly}
            onChange={(event) => set({ isActive: event.target.checked })}
            className="h-4 w-4 rounded border-border"
          />
          Equipamento ativo
        </label>
      )}
    </div>
  );
};

export default EquipmentFields;
