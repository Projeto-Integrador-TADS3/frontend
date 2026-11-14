import { Fragment, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Building2, CalendarDays, FlaskConical, RotateCcw, UserRound, X } from "lucide-react";
import {
  DebouncedSearchInput,
  filterTriggerClass,
  MultiSelect,
  SearchableSelect,
} from "@/components/filters/FilterControls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import type { SetFiltersOptions } from "@/hooks/use-proposal-filters";
import {
  CERTIFICATION_BODY_TYPE_LABELS,
  DELIVERABLE_LABELS,
  getCertificationBodies,
  getClients,
  getEquipments,
  getLaboratories,
  getUsers,
  PROPOSAL_STAGE_LABELS,
  PROPOSAL_STATUS_LABELS,
} from "@/lib/catalog";
import {
  MONTH_NAMES,
  PERIOD_PRESETS,
  type FilterField,
  type PeriodPreset,
  type ProposalFilterState,
} from "@/lib/proposal-filters";
import { queryKeys } from "@/lib/query-keys";
import { isEngenheiro, ROLES } from "@/lib/roles";
import { cn } from "@/lib/utils";

interface ProposalFiltersBarProps {
  filters: ProposalFilterState;
  onChange: (patch: Partial<ProposalFilterState>, options?: SetFiltersOptions) => void;
  onReset: () => void;
  /** Which controls to show. "user" is always hidden for Engenheiro. */
  fields: FilterField[];
  isFiltered?: boolean;
  /** Overrides the period labels (the engineering dashboard filters by approval date). */
  periodHint?: string;
  /** Extra controls aligned to the right (export button, toggles...). */
  actions?: ReactNode;
  className?: string;
}

const STATUS_OPTIONS = Object.entries(PROPOSAL_STATUS_LABELS).map(([value, label]) => ({
  value: Number(value),
  label,
}));

const STAGE_OPTIONS = Object.entries(PROPOSAL_STAGE_LABELS).map(([value, label]) => ({
  value: Number(value),
  label,
}));

const DELIVERABLE_OPTIONS = Object.entries(DELIVERABLE_LABELS).map(([value, label]) => ({
  value: Number(value),
  label,
}));

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 8 }, (_, index) => currentYear - index);
const WHOLE_YEAR = "0";

const ProposalFiltersBar = ({
  filters,
  onChange,
  onReset,
  fields,
  isFiltered,
  periodHint,
  actions,
  className,
}: ProposalFiltersBarProps) => {
  const { session } = useAuth();
  const has = (field: FilterField) => fields.includes(field);
  const showUser = has("user") && !isEngenheiro(session?.user.role);
  const showEquipmentChip = has("equipment") && Boolean(filters.equipmentId);

  const clientsQuery = useQuery({
    queryKey: queryKeys.clients,
    queryFn: getClients,
    enabled: has("client"),
    staleTime: 60_000,
  });
  const usersQuery = useQuery({
    queryKey: queryKeys.users,
    queryFn: getUsers,
    enabled: showUser,
    staleTime: 60_000,
  });
  // Inclui inativos: propostas antigas podem usar laboratório/organismo desativado.
  const laboratoriesQuery = useQuery({
    queryKey: queryKeys.catalog.laboratoriesAll,
    queryFn: () => getLaboratories(true),
    enabled: has("laboratory"),
    staleTime: 60_000,
  });
  const certificationBodiesQuery = useQuery({
    queryKey: queryKeys.catalog.certificationBodiesAll,
    queryFn: () => getCertificationBodies(true),
    enabled: has("certificationBody"),
    staleTime: 60_000,
  });
  const equipmentsQuery = useQuery({
    queryKey: queryKeys.catalog.equipments,
    queryFn: () => getEquipments({ includeInactive: true }),
    enabled: showEquipmentChip,
    staleTime: 60_000,
  });

  const clientOptions = useMemo(
    () =>
      (clientsQuery.data ?? [])
        .map((client) => ({
          value: client.id,
          label: client.tradeName || client.name,
          description: [client.tradeName ? client.name : "", client.cnpj].filter(Boolean).join(" · "),
        }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [clientsQuery.data],
  );

  const userOptions = useMemo(
    () =>
      (usersQuery.data ?? [])
        .filter((user) => user.role === ROLES.Comercial || user.role === ROLES.Admin)
        .map((user) => ({ value: user.id, label: user.name, description: user.role }))
        .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
    [usersQuery.data],
  );

  const laboratoryOptions = useMemo(
    () =>
      (laboratoriesQuery.data ?? []).map((laboratory) => ({
        value: laboratory.id,
        label: laboratory.name,
        description: laboratory.isActive ? undefined : "Inativo",
      })),
    [laboratoriesQuery.data],
  );

  const certificationBodyOptions = useMemo(
    () =>
      (certificationBodiesQuery.data ?? []).map((body) => ({
        value: body.id,
        label: body.name,
        description: [CERTIFICATION_BODY_TYPE_LABELS[body.type], body.isActive ? "" : "Inativo"]
          .filter(Boolean)
          .join(" · "),
      })),
    [certificationBodiesQuery.data],
  );

  // Sem laboratórios cadastrados o filtro não tem utilidade (a menos que já venha na URL).
  const showLaboratory = has("laboratory") && (laboratoryOptions.length > 0 || Boolean(filters.laboratoryId));

  const equipmentName = equipmentsQuery.data?.find(
    (equipment) => equipment.id === filters.equipmentId,
  )?.name;

  const handlePeriodChange = (value: string) => {
    const period = value as PeriodPreset;
    if (period === "month") {
      const now = new Date();
      onChange({
        period,
        year: filters.year ?? now.getFullYear(),
        month: filters.year ? filters.month : now.getMonth() + 1,
      });
      return;
    }
    onChange({ period, from: filters.from, to: filters.to });
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-3 lg:flex-row lg:items-start lg:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {has("search") && (
          <DebouncedSearchInput
            value={filters.search}
            onChange={(search) => onChange({ search }, { replace: true })}
            placeholder="Código, cliente, CNPJ, contato, equipamento..."
            className="w-full sm:w-72"
          />
        )}

        {has("period") && (
          <>
            <Select value={filters.period} onValueChange={handlePeriodChange}>
              <SelectTrigger
                className={cn(
                  filterTriggerClass,
                  "w-auto min-w-[170px] gap-2 ring-offset-0 focus:ring-offset-0",
                )}
                aria-label={periodHint ?? "Período"}
                title={periodHint}
              >
                <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIOD_PRESETS.map((preset, index) => (
                  <Fragment key={preset.value}>
                    {index === PERIOD_PRESETS.length - 2 && <SelectSeparator />}
                    <SelectItem value={preset.value}>{preset.label}</SelectItem>
                  </Fragment>
                ))}
              </SelectContent>
            </Select>

            {filters.period === "month" && (
              <>
                <Select
                  value={filters.month ? String(filters.month) : WHOLE_YEAR}
                  onValueChange={(value) =>
                    onChange({ month: value === WHOLE_YEAR ? undefined : Number(value) })
                  }
                >
                  <SelectTrigger
                    className={cn(filterTriggerClass, "w-[150px] ring-offset-0")}
                    aria-label="Mês"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={WHOLE_YEAR}>Ano inteiro</SelectItem>
                    <SelectSeparator />
                    {MONTH_NAMES.map((name, index) => (
                      <SelectItem key={name} value={String(index + 1)}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={String(filters.year ?? currentYear)}
                  onValueChange={(value) => onChange({ year: Number(value) })}
                >
                  <SelectTrigger
                    className={cn(filterTriggerClass, "w-[100px] ring-offset-0")}
                    aria-label="Ano"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {YEAR_OPTIONS.map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}

            {filters.period === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={filters.from ?? ""}
                  max={filters.to}
                  onChange={(event) =>
                    onChange({ period: "custom", from: event.target.value || undefined })
                  }
                  className={cn(filterTriggerClass, "w-[150px]")}
                  aria-label="Data inicial"
                />
                <span className="text-xs text-muted-foreground">até</span>
                <input
                  type="date"
                  value={filters.to ?? ""}
                  min={filters.from}
                  onChange={(event) =>
                    onChange({ period: "custom", to: event.target.value || undefined })
                  }
                  className={cn(filterTriggerClass, "w-[150px]")}
                  aria-label="Data final"
                />
              </div>
            )}
          </>
        )}

        {has("client") && (
          <SearchableSelect
            value={filters.clientId}
            onChange={(clientId) => onChange({ clientId })}
            options={clientOptions}
            allLabel="Todos os clientes"
            searchPlaceholder="Buscar cliente ou CNPJ..."
            emptyText="Nenhum cliente encontrado."
            loading={clientsQuery.isLoading}
            icon={<Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />}
            className="max-w-[240px]"
          />
        )}

        {showUser && (
          <SearchableSelect
            value={filters.userId}
            onChange={(userId) => onChange({ userId })}
            options={userOptions}
            allLabel="Todos os responsáveis"
            searchPlaceholder="Buscar responsável..."
            emptyText="Nenhum usuário encontrado."
            loading={usersQuery.isLoading}
            icon={<UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />}
            className="max-w-[220px]"
          />
        )}

        {has("status") && (
          <MultiSelect
            label="Status"
            value={filters.status}
            onChange={(status) => onChange({ status })}
            options={STATUS_OPTIONS}
          />
        )}

        {has("stage") && (
          <MultiSelect
            label="Etapa"
            value={filters.stage}
            onChange={(stage) => onChange({ stage })}
            options={STAGE_OPTIONS}
          />
        )}

        {showLaboratory && (
          <SearchableSelect
            value={filters.laboratoryId}
            onChange={(laboratoryId) => onChange({ laboratoryId })}
            options={laboratoryOptions}
            allLabel="Todos os laboratórios"
            searchPlaceholder="Buscar laboratório..."
            emptyText="Nenhum laboratório encontrado."
            loading={laboratoriesQuery.isLoading}
            icon={<FlaskConical className="h-4 w-4 shrink-0 text-muted-foreground" />}
            className="max-w-[220px]"
          />
        )}

        {has("certificationBody") && (
          <SearchableSelect
            value={filters.certificationBodyId}
            onChange={(certificationBodyId) => onChange({ certificationBodyId })}
            options={certificationBodyOptions}
            allLabel="Todos os organismos"
            searchPlaceholder="Buscar organismo..."
            emptyText="Nenhum organismo encontrado."
            loading={certificationBodiesQuery.isLoading}
            icon={<BadgeCheck className="h-4 w-4 shrink-0 text-muted-foreground" />}
            className="max-w-[220px]"
          />
        )}

        {has("deliverable") && (
          <MultiSelect
            label="Entregáveis"
            value={filters.deliverable ?? []}
            onChange={(deliverable) => onChange({ deliverable })}
            options={DELIVERABLE_OPTIONS}
          />
        )}

        {showEquipmentChip && (
          <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-foreground/40 bg-accent/40 px-3 text-sm">
            <span className="text-muted-foreground">Equipamento:</span>
            <span className="max-w-[180px] truncate font-medium">{equipmentName ?? "selecionado"}</span>
            <button
              type="button"
              onClick={() => onChange({ equipmentId: undefined })}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Remover filtro de equipamento"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}

        {isFiltered && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar filtros
          </button>
        )}
      </div>

      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};

export default ProposalFiltersBar;
