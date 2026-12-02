import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { formatCurrency, formatHours } from "@/lib/catalog";
import {
  ROLE_SUGGESTIONS,
  computeBasePrice,
  computeTotalHours,
  isNonNegativeAmount,
  roleHourBasePrice,
  validateRoleHour,
} from "@/lib/service-pricing";

export interface RoleHourFormRow {
  role: string;
  hours: string;
  hourlyRate: string;
}

export interface ServicePricingForm {
  price: string;
  roleHours: RoleHourFormRow[];
}

interface ServicePricingSectionProps {
  value: ServicePricingForm;
  onChange: (patch: Partial<ServicePricingForm>) => void;
  /** Cargos já usados em outros serviços, para sugerir no campo. */
  knownRoles?: string[];
}

const emptyRow: RoleHourFormRow = { role: "", hours: "", hourlyRate: "" };

const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

const toNumbers = (rows: RoleHourFormRow[]) =>
  rows.map((row) => ({ hours: Number(row.hours) || 0, hourlyRate: Number(row.hourlyRate) || 0 }));

/**
 * Horas por cargo e preço do serviço. Só deve ser
 * renderizado para Comercial/Admin: o Engenheiro nunca vê esta seção.
 */
const ServicePricingSection = ({ value, onChange, knownRoles = [] }: ServicePricingSectionProps) => {
  const [draft, setDraft] = useState<RoleHourFormRow | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftError, setDraftError] = useState("");

  const priceValid = isNonNegativeAmount(value.price);
  const hasRoleHours = value.roleHours.length > 0;
  // Sem horas por cargo não há preço-base: o valor salvo em serviços antigos era só uma cópia do preço.
  const basePrice = hasRoleHours ? computeBasePrice(toNumbers(value.roleHours)) : null;
  const totalHours = computeTotalHours(toNumbers(value.roleHours));
  const roleOptions = Array.from(new Set([...ROLE_SUGGESTIONS, ...knownRoles].filter(Boolean)));

  const openAdd = () => {
    setDraft(emptyRow);
    setEditingIndex(null);
    setDraftError("");
  };

  const openEdit = (index: number) => {
    setDraft(value.roleHours[index]);
    setEditingIndex(index);
    setDraftError("");
  };

  const cancelDraft = () => {
    setDraft(null);
    setEditingIndex(null);
    setDraftError("");
  };

  const saveDraft = () => {
    if (!draft) return;
    const error = validateRoleHour(draft);
    if (error) {
      setDraftError(error);
      return;
    }
    const row = { ...draft, role: draft.role.trim() };
    const roleHours =
      editingIndex === null
        ? [...value.roleHours, row]
        : value.roleHours.map((item, index) => (index === editingIndex ? row : item));
    onChange({ roleHours });
    cancelDraft();
  };

  const removeRow = (index: number) => {
    onChange({ roleHours: value.roleHours.filter((_, rowIndex) => rowIndex !== index) });
    if (editingIndex === index) cancelDraft();
  };

  return (
    <div className="mt-5 space-y-5">
      <section className="rounded-lg border border-border p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Horas por cargo</p>
            <p className="text-xs text-muted-foreground">
              Quantas horas cada cargo precisou para executar o serviço.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            disabled={draft !== null}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </button>
        </div>

        {draft && (
          <div className="mb-3 rounded-md border border-dashed border-border bg-muted/30 p-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_0.6fr_0.8fr]">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-muted-foreground" htmlFor="role-hour-role">Cargo</label>
                <input
                  id="role-hour-role"
                  list="role-hour-options"
                  autoFocus
                  value={draft.role}
                  onChange={(event) => setDraft({ ...draft, role: event.target.value })}
                  placeholder="Ex.: Engenheiro"
                  className={inputClass}
                />
                <datalist id="role-hour-options">
                  {roleOptions.map((role) => (
                    <option key={role} value={role} />
                  ))}
                </datalist>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-muted-foreground" htmlFor="role-hour-hours">Horas</label>
                <input
                  id="role-hour-hours"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={draft.hours}
                  onChange={(event) => setDraft({ ...draft, hours: event.target.value })}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-muted-foreground" htmlFor="role-hour-rate">Valor/hora (R$)</label>
                <input
                  id="role-hour-rate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.hourlyRate}
                  onChange={(event) => setDraft({ ...draft, hourlyRate: event.target.value })}
                  placeholder="0,00"
                  className={inputClass}
                />
              </div>
            </div>
            {draftError && <p className="mt-2 text-xs text-red-600">{draftError}</p>}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelDraft}
                className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
              >
                <X className="h-3.5 w-3.5" /> Cancelar
              </button>
              <button
                type="button"
                onClick={saveDraft}
                className="inline-flex items-center gap-1 rounded-md bg-foreground px-3 py-1.5 text-xs font-semibold text-background hover:opacity-90"
              >
                <Check className="h-3.5 w-3.5" /> {editingIndex === null ? "Adicionar lançamento" : "Salvar lançamento"}
              </button>
            </div>
          </div>
        )}

        {value.roleHours.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum lançamento de horas.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="py-2 pr-2">Cargo</th>
                <th className="py-2 pr-2 text-right">Horas</th>
                <th className="py-2 pr-2 text-right">Valor/hora</th>
                <th className="py-2 pr-2 text-right">Subtotal</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {value.roleHours.map((row, index) => (
                <tr key={`${row.role}-${index}`} className="border-b border-border last:border-0">
                  <td className="py-2 pr-2">{row.role}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{formatHours(Number(row.hours))}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{formatCurrency(Number(row.hourlyRate))}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">
                    {formatCurrency(roleHourBasePrice({ hours: Number(row.hours), hourlyRate: Number(row.hourlyRate) }))}
                  </td>
                  <td className="py-2 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(index)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label={`Editar lançamento de ${row.role}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Remover lançamento de ${row.role}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="mt-3 flex items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            Preço base por horas{hasRoleHours ? ` · ${formatHours(totalHours)}` : " · lance as horas por cargo para calcular"}
          </span>
          <span className="font-semibold tabular-nums">{basePrice === null ? "—" : formatCurrency(basePrice)}</span>
        </div>
      </section>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground" htmlFor="service-price">Preço (R$)</label>
        <input
          id="service-price"
          type="number"
          min="0"
          step="0.01"
          value={value.price}
          onChange={(event) => onChange({ price: event.target.value })}
          placeholder="0,00"
          aria-invalid={value.price !== "" && !priceValid}
          className={`${inputClass} py-2.5`}
        />
        {value.price !== "" && !priceValid && <p className="text-[11px] text-red-600">Informe um valor não-negativo.</p>}
      </div>
    </div>
  );
};

export default ServicePricingSection;
