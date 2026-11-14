import { type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlarmClock,
  CalendarClock,
  ClipboardCheck,
  Cog,
  FlaskConical,
  HardHat,
  ListFilter,
  PlayCircle,
  ShieldAlert,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartLegend,
  ChartTooltipCard,
  DistributionBars,
  EmptyState,
  ErrorBanner,
  KpiCard,
  KpiGridSkeleton,
  Panel,
  PanelLink,
  PanelSkeleton,
  tdClass,
  thClass,
} from "@/components/dashboard/DashboardUI";
import ProposalFiltersBar from "@/components/filters/ProposalFiltersBar";
import DeliverableChips from "@/components/proposal/DeliverableChips";
import { useAuth } from "@/contexts/AuthContext";
import { useProposalFilters } from "@/hooks/use-proposal-filters";
import {
  formatDate,
  formatHours,
  formatNumber,
  getEngineeringDashboard,
  getProposalStageLabel,
  type EngineeringDashboardDto,
  type EngineeringQueueItemDto,
  type ProposalSort,
} from "@/lib/catalog";
import { CHART_COLORS, STAGE_COLORS } from "@/lib/dashboard-metrics";
import {
  DASHBOARD_ENGINEERING_FIELDS,
  describePeriod,
  parseMonthKey,
  proposalListHref,
  type ProposalFilterState,
} from "@/lib/proposal-filters";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { ROLES } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** Approved and not concluded. */
const OPEN_STAGES = [1, 2, 3];

interface EngineeringDashboardProps {
  headerExtra?: ReactNode;
}

const EngineeringDashboard = ({ headerExtra }: EngineeringDashboardProps) => {
  const navigate = useNavigate();
  const { session } = useAuth();
  // Comercial gets 403 here; never even call it.
  const canView = session?.user.role !== ROLES.Comercial;
  const { filters, apiFilters, isFiltered, setFilters, resetFilters } = useProposalFilters({
    defaultPeriod: "last-12-months",
    fields: DASHBOARD_ENGINEERING_FIELDS,
  });

  const query = useQuery({
    queryKey: queryKeys.dashboardEngineering(apiFilters),
    queryFn: () => getEngineeringDashboard(apiFilters),
    enabled: canView,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    placeholderData: (previous) => previous,
  });
  const data = query.data;

  /** "Em aberto" indicators ignore the period: link with the client filter only. */
  const openHref = (patch: Partial<ProposalFilterState> = {}, sort?: ProposalSort) =>
    proposalListHref(
      { clientId: filters.clientId, status: [2], stage: OPEN_STAGES, ...patch },
      { sort },
    );

  const periodHref = (patch: Partial<ProposalFilterState> = {}) =>
    proposalListHref({
      period: filters.period,
      from: filters.from,
      to: filters.to,
      year: filters.year,
      month: filters.month,
      clientId: filters.clientId,
      ...patch,
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Painel de Engenharia</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data?.period.label || describePeriod(filters)} · período pela data de aprovação · fila e
            indicadores em aberto mostram tudo que está pendente
          </p>
        </div>
        {headerExtra}
      </div>

      <ProposalFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        fields={DASHBOARD_ENGINEERING_FIELDS}
        isFiltered={isFiltered}
        periodHint="Período de aprovação"
        actions={
          <Link
            to={openHref({}, "delivery")}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-accent"
          >
            <ListFilter className="h-4 w-4" />
            Ver em execução
          </Link>
        }
      />

      <ErrorBanner error={query.error} fallback="Não foi possível carregar o painel de engenharia." />

      {!data && query.isLoading ? (
        <EngineeringSkeleton />
      ) : data ? (
        <div className={cn("space-y-6 transition-opacity", query.isFetching && query.isPlaceholderData && "opacity-60")}>
          <EngineeringKpis data={data} openHref={openHref} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel
              title="Horas aprovadas por mês"
              description={
                <>
                  Horas de engenheiro e técnico por mês de aprovação ·{" "}
                  <span className="font-medium text-foreground">{data.kpis.approvedInPeriod}</span> aprovadas e{" "}
                  <span className="font-medium text-foreground">{data.kpis.completedInPeriod}</span> concluídas no
                  período
                </>
              }
              className="xl:col-span-2"
              action={
                <ChartLegend
                  items={[
                    { label: "Engenheiro", color: CHART_COLORS.engineer },
                    { label: "Técnico", color: CHART_COLORS.technician },
                    { label: "Aprovadas", color: CHART_COLORS.approved, line: true },
                  ]}
                />
              }
            >
              {data.monthly.every((month) => month.approved === 0 && month.engineerHours + month.technicianHours === 0) ? (
                <EmptyState title="Nenhuma proposta aprovada no período" className="h-72" />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={data.monthly}
                      margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                      className="cursor-pointer"
                      onClick={(state) => {
                        const month = state?.activePayload?.[0]?.payload as
                          | EngineeringDashboardDto["monthly"][number]
                          | undefined;
                        const parsed = month ? parseMonthKey(month.month) : null;
                        if (parsed) navigate(periodHref({ period: "month", ...parsed, status: [2] }));
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={CHART_COLORS.axis} />
                      <YAxis
                        yAxisId="hours"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        width={44}
                        stroke={CHART_COLORS.axis}
                        tickFormatter={(value: number) => `${formatNumber(value)} h`}
                      />
                      <YAxis
                        yAxisId="count"
                        orientation="right"
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        width={28}
                        stroke={CHART_COLORS.axis}
                      />
                      <Tooltip
                        cursor={{ fill: "hsl(var(--accent))" }}
                        content={
                          <ChartTooltipCard
                            formatters={{
                              engineerHours: (value) => formatHours(value),
                              technicianHours: (value) => formatHours(value),
                            }}
                            footer="Clique para listar as aprovadas do mês"
                          />
                        }
                      />
                      <Bar yAxisId="hours" dataKey="engineerHours" name="Horas engenheiro" stackId="hours" fill={CHART_COLORS.engineer} maxBarSize={28} />
                      <Bar
                        yAxisId="hours"
                        dataKey="technicianHours"
                        name="Horas técnico"
                        stackId="hours"
                        fill={CHART_COLORS.technician}
                        radius={[3, 3, 0, 0]}
                        maxBarSize={28}
                      />
                      <Line
                        yAxisId="count"
                        type="monotone"
                        dataKey="approved"
                        name="Aprovadas"
                        stroke={CHART_COLORS.approved}
                        strokeWidth={2}
                        dot={{ r: 2.5 }}
                        activeDot={{ r: 4 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel title="Aprovadas por etapa" description="Em aberto (todas) e concluídas no período · clique para filtrar">
              <DistributionBars
                items={data.byStage.map((item) => ({
                  key: item.key,
                  label: item.label,
                  count: item.count,
                  color: STAGE_COLORS[item.key] ?? "#64748b",
                  to:
                    item.key === 4
                      ? periodHref({ status: [2], stage: [4] })
                      : openHref({ stage: [item.key] }, "delivery"),
                }))}
              />
            </Panel>
          </div>

          <QueuePanel queue={data.queue} moreHref={openHref({}, "delivery")} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel title="Equipamentos em demanda" description="Em propostas aprovadas ainda não concluídas" flush>
              {data.topEquipments.length === 0 ? (
                <div className="px-5 pb-3">
                  <EmptyState title="Nenhum equipamento em execução" icon={Wrench} />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-y border-border">
                        <th className={thClass}>Equipamento</th>
                        <th className={cn(thClass, "text-right")}>Prop.</th>
                        <th className={cn(thClass, "text-right")}>Qtd.</th>
                        <th className={cn(thClass, "text-right")}>Amostras</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topEquipments.map((equipment) => (
                        <tr key={equipment.equipmentId} className="border-b border-border last:border-0 hover:bg-accent/30">
                          <td className={cn(tdClass, "max-w-[200px]")}>
                            <Link
                              to={openHref({ equipmentId: equipment.equipmentId }, "delivery")}
                              className="block truncate font-medium underline-offset-2 hover:underline"
                              title="Ver propostas em aberto com este equipamento"
                            >
                              {equipment.equipmentName}
                            </Link>
                            <span className="text-[11px] text-muted-foreground">{equipment.manufacturerName}</span>
                          </td>
                          <td className={cn(tdClass, "text-right tabular-nums")}>{equipment.proposals}</td>
                          <td className={cn(tdClass, "text-right tabular-nums")}>{formatNumber(equipment.quantity)}</td>
                          <td className={cn(tdClass, "text-right tabular-nums")}>{formatNumber(equipment.samples)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title="Tecnologias" description="Itens em propostas aprovadas ainda não concluídas" flush>
              {data.technologies.length === 0 ? (
                <div className="px-5 pb-3">
                  <EmptyState title="Nenhuma tecnologia em execução" icon={Cog} />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-y border-border">
                        <th className={thClass}>Tecnologia</th>
                        <th className={cn(thClass, "text-right")}>Itens</th>
                        <th className={cn(thClass, "text-right")}>Qtd.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.technologies.map((technology) => (
                        <tr key={technology.technologyName} className="border-b border-border last:border-0">
                          <td className={cn(tdClass, "font-medium")}>{technology.technologyName || "-"}</td>
                          <td className={cn(tdClass, "text-right tabular-nums")}>{technology.items}</td>
                          <td className={cn(tdClass, "text-right tabular-nums")}>{formatNumber(technology.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <CatalogPendingPanel catalog={data.catalog} />
          </div>
        </div>
      ) : null}
    </div>
  );
};

const EngineeringKpis = ({
  data,
  openHref,
}: {
  data: EngineeringDashboardDto;
  openHref: (patch?: Partial<ProposalFilterState>, sort?: ProposalSort) => string;
}) => {
  const { kpis } = data;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Em execução (aberto)"
        value={formatNumber(kpis.openExecution)}
        icon={PlayCircle}
        iconClass="bg-blue-50 text-blue-600"
        hint={`${kpis.inExecution} na etapa "Em execução"`}
        to={openHref({}, "delivery")}
      />
      <KpiCard
        label="Aguardando início"
        value={formatNumber(kpis.awaitingStart)}
        icon={CalendarClock}
        iconClass="bg-slate-100 text-slate-700"
        hint="Aprovadas em análise ou aguardando cliente"
        to={openHref({ stage: [1, 2] }, "delivery")}
      />
      <KpiCard
        label="Atrasadas"
        value={formatNumber(kpis.overdue)}
        icon={TriangleAlert}
        tone={kpis.overdue > 0 ? "danger" : "default"}
        iconClass="bg-emerald-50 text-emerald-600"
        hint={kpis.overdue > 0 ? "Entrega prevista já passou" : "Nenhuma entrega atrasada"}
        to={openHref({}, "delivery")}
      />
      <KpiCard
        label="Vencem em 7 dias"
        value={formatNumber(kpis.dueNext7Days)}
        icon={AlarmClock}
        tone={kpis.dueNext7Days > 0 ? "warning" : "default"}
        iconClass="bg-slate-100 text-slate-700"
        hint="Entrega prevista nos próximos 7 dias"
        to={openHref({}, "delivery")}
      />
      <KpiCard
        label="Horas engenheiro em aberto"
        value={formatHours(kpis.openEngineerHours)}
        icon={HardHat}
        iconClass="bg-blue-50 text-blue-700"
        hint="Soma das análises críticas em aberto"
      />
      <KpiCard
        label="Horas técnico em aberto"
        value={formatHours(kpis.openTechnicianHours)}
        icon={Wrench}
        iconClass="bg-sky-50 text-sky-600"
        hint="Soma das análises críticas em aberto"
      />
      <KpiCard
        label="Equipamentos / amostras a testar"
        value={`${formatNumber(kpis.openEquipmentQuantity)} / ${formatNumber(kpis.openSampleQuantity)}`}
        icon={FlaskConical}
        iconClass="bg-violet-50 text-violet-600"
        hint="Em propostas aprovadas não concluídas"
      />
      <KpiCard
        label="Aguardando análise técnica"
        value={formatNumber(kpis.pendingTechnicalAnalysis)}
        icon={ClipboardCheck}
        iconClass="bg-amber-50 text-amber-600"
        hint='Emitidas na etapa "Em análise"'
        to={proposalListHref({ status: [1], stage: [1] }, { sort: "createdAt" })}
      />
    </div>
  );
};

const DeadlineBadge = ({ item }: { item: EngineeringQueueItemDto }) => {
  const days = item.daysRemaining;
  if (days === null || days === undefined) {
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">Sem prazo</span>;
  }
  if (days < 0) {
    const late = Math.abs(days);
    return (
      <span className="whitespace-nowrap rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
        Atrasada {late} {late === 1 ? "dia" : "dias"}
      </span>
    );
  }
  if (days <= 7) {
    return (
      <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
        {days === 0 ? "Vence hoje" : `Vence em ${days} ${days === 1 ? "dia" : "dias"}`}
      </span>
    );
  }
  return (
    <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
      No prazo · {days} dias
    </span>
  );
};

const QueuePanel = ({ queue, moreHref }: { queue: EngineeringQueueItemDto[]; moreHref: string }) => {
  const navigate = useNavigate();
  return (
    <Panel
      title="Fila de execução"
      description="Aprovadas não concluídas, pelo prazo de entrega (dias corridos)"
      action={<PanelLink to={moreHref}>Abrir na lista</PanelLink>}
      flush
    >
      {queue.length === 0 ? (
        <div className="px-5 pb-3">
          <EmptyState title="Fila vazia" description="Nenhuma proposta aprovada aguardando execução." icon={PlayCircle} />
        </div>
      ) : (
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-y border-border">
                <th className={thClass}>Prazo</th>
                <th className={thClass}>Proposta</th>
                <th className={thClass}>Cliente</th>
                <th className={thClass}>Etapa</th>
                <th className={thClass}>Aprovada</th>
                <th className={thClass}>Entrega prevista</th>
                <th className={cn(thClass, "text-right")}>Itens</th>
                <th className={cn(thClass, "text-right")}>Equip. / Amostras</th>
                <th className={cn(thClass, "text-right")}>Horas eng. / téc.</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((item) => {
                const overdue = (item.daysRemaining ?? 0) < 0;
                return (
                  <tr
                    key={item.id}
                    onClick={() => navigate(`/admin/propostas/${item.id}`)}
                    className={cn(
                      "cursor-pointer border-b border-border last:border-0 hover:bg-accent/30",
                      overdue && "bg-red-50/40",
                    )}
                  >
                    <td className={tdClass}>
                      <DeadlineBadge item={item} />
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap font-mono text-xs font-semibold")}>
                      <Link
                        to={`/admin/propostas/${item.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="underline-offset-2 hover:underline"
                      >
                        {item.displayCode}
                      </Link>
                    </td>
                    <td className={cn(tdClass, "max-w-[220px]")}>
                      <p className="truncate font-medium">{item.clientName}</p>
                      <DeliverableChips deliverables={item.deliverables} className="mt-1" />
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap text-muted-foreground")}>
                      {getProposalStageLabel(item.stage)}
                    </td>
                    <td className={cn(tdClass, "text-muted-foreground")}>{formatDate(item.approvedAt)}</td>
                    <td className={cn(tdClass, overdue ? "font-semibold text-red-600" : "text-muted-foreground")}>
                      {formatDate(item.expectedDeliveryAt)}
                    </td>
                    <td className={cn(tdClass, "text-right tabular-nums")}>{item.itemsCount}</td>
                    <td className={cn(tdClass, "whitespace-nowrap text-right tabular-nums")}>
                      {formatNumber(item.equipmentQuantity)} / {formatNumber(item.sampleQuantity)}
                    </td>
                    <td className={cn(tdClass, "whitespace-nowrap text-right tabular-nums")}>
                      {formatHours(item.engineerHours)} / {formatHours(item.technicianHours)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

const CatalogPendingPanel = ({ catalog }: { catalog: EngineeringDashboardDto["catalog"] }) => {
  const pending = catalog.analysesWithoutHours.length + catalog.equipmentsWithoutServices.length;
  return (
    <Panel
      title="Pendências de cadastro"
      description={`${catalog.activeEquipments} equipamentos ativos · ${catalog.inactiveEquipments} inativos · ${catalog.criticalAnalyses} análises críticas`}
    >
      {pending === 0 ? (
        <EmptyState title="Cadastro em dia" description="Todas as análises têm horas e todos os equipamentos ativos têm serviços." icon={ClipboardCheck} />
      ) : (
        <div className="space-y-4">
          {catalog.analysesWithoutHours.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                  Análises sem horas ({catalog.analysesWithoutHours.length})
                </p>
                <PanelLink to="/admin/analises-criticas">Corrigir</PanelLink>
              </div>
              <ul className="max-h-40 space-y-1 overflow-y-auto">
                {catalog.analysesWithoutHours.map((analysis) => (
                  <li key={analysis.id}>
                    <Link
                      to="/admin/analises-criticas"
                      className="block truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                    >
                      {analysis.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {catalog.equipmentsWithoutServices.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Wrench className="h-3.5 w-3.5 text-amber-600" />
                Equipamentos ativos sem serviços ({catalog.equipmentsWithoutServices.length})
              </p>
              <ul className="max-h-40 space-y-1 overflow-y-auto">
                {catalog.equipmentsWithoutServices.map((equipment) => (
                  <li key={equipment.id}>
                    <Link
                      to={`/admin/equipamentos/${equipment.id}`}
                      className="block truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                    >
                      {equipment.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
};

const EngineeringSkeleton = () => (
  <div className="space-y-6">
    <KpiGridSkeleton />
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <PanelSkeleton className="xl:col-span-2" rows={7} />
      <PanelSkeleton rows={4} />
    </div>
    <PanelSkeleton rows={6} />
  </div>
);

export default EngineeringDashboard;
