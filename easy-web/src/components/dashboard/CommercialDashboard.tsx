import { type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Banknote,
  Building2,
  Clock,
  FileText,
  Hourglass,
  ListFilter,
  Percent,
  Receipt,
  Timer,
  TrendingUp,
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
  InlineBar,
  KpiCard,
  KpiGridSkeleton,
  Panel,
  PanelLink,
  PanelSkeleton,
  tdClass,
  thClass,
} from "@/components/dashboard/DashboardUI";
import ProposalFiltersBar from "@/components/filters/ProposalFiltersBar";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { useProposalFilters } from "@/hooks/use-proposal-filters";
import {
  formatDate,
  formatNumber,
  formatPercent,
  getCommercialDashboard,
  getProposalStageLabel,
  type CommercialDashboardDto,
  proposalValue,
} from "@/lib/catalog";
import {
  CHART_COLORS,
  computeDelta,
  daysOpenClass,
  STAGE_COLORS,
  STATUS_COLORS,
} from "@/lib/dashboard-metrics";
import {
  DASHBOARD_COMMERCIAL_FIELDS,
  describePeriod,
  parseMonthKey,
  proposalListHref,
  type ProposalFilterState,
} from "@/lib/proposal-filters";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { isAdmin, ROLES } from "@/lib/roles";
import { cn } from "@/lib/utils";

const compactCurrency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

interface CommercialDashboardProps {
  /** Rendered next to the title (Admin tabs). */
  headerExtra?: ReactNode;
}

const CommercialDashboard = ({ headerExtra }: CommercialDashboardProps) => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { money } = useCanSeePrices();
  const role = session?.user.role;
  const showTeam = isAdmin(role);
  // Engenheiro gets 403 here; never even call it.
  const canView = role === ROLES.Admin || role === ROLES.Comercial;
  const { filters, apiFilters, isFiltered, setFilters, resetFilters } = useProposalFilters({
    defaultPeriod: "last-12-months",
    fields: DASHBOARD_COMMERCIAL_FIELDS,
  });

  const query = useQuery({
    queryKey: queryKeys.dashboardCommercial(apiFilters),
    queryFn: () => getCommercialDashboard(apiFilters),
    enabled: canView,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    placeholderData: (previous) => previous,
  });
  const data = query.data;

  /** Drill-down to the list keeping the dashboard's period / client / responsável. */
  const listHref = (patch: Partial<ProposalFilterState> = {}) =>
    proposalListHref({
      period: filters.period,
      from: filters.from,
      to: filters.to,
      year: filters.year,
      month: filters.month,
      clientId: filters.clientId,
      userId: filters.userId,
      ...patch,
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Painel Comercial</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data?.period.label || describePeriod(filters)} · datas pela emissão · atualiza em tempo real
          </p>
        </div>
        {headerExtra}
      </div>

      <ProposalFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        fields={DASHBOARD_COMMERCIAL_FIELDS}
        isFiltered={isFiltered}
        actions={
          <Link
            to={listHref()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-accent"
          >
            <ListFilter className="h-4 w-4" />
            Ver propostas
          </Link>
        }
      />

      <ErrorBanner error={query.error} fallback="Não foi possível carregar o painel comercial." />

      {!data && query.isLoading ? (
        <CommercialSkeleton />
      ) : data ? (
        <div className={cn("space-y-6 transition-opacity", query.isFetching && query.isPlaceholderData && "opacity-60")}>
          <CommercialKpis data={data} money={money} listHref={listHref} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel
              title="Evolução mensal"
              description="Propostas emitidas, aprovadas e reprovadas por mês de emissão · clique em um mês para ver as propostas"
              className="xl:col-span-2"
              action={
                <ChartLegend
                  items={[
                    { label: "Emitidas", color: CHART_COLORS.issued },
                    { label: "Aprovadas", color: CHART_COLORS.approved },
                    { label: "Reprovadas", color: CHART_COLORS.rejected },
                    { label: "Valor aprovado", color: CHART_COLORS.value, line: true },
                  ]}
                />
              }
            >
              {data.monthly.every((month) => month.issued + month.approved + month.rejected === 0) ? (
                <EmptyState title="Sem propostas no período" className="h-72" />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={data.monthly}
                      margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                      className="cursor-pointer"
                      onClick={(state) => {
                        const month = state?.activePayload?.[0]?.payload as
                          | CommercialDashboardDto["monthly"][number]
                          | undefined;
                        const parsed = month ? parseMonthKey(month.month) : null;
                        if (parsed) navigate(listHref({ period: "month", ...parsed }));
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={CHART_COLORS.axis} />
                      <YAxis
                        yAxisId="count"
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        width={32}
                        stroke={CHART_COLORS.axis}
                      />
                      <YAxis
                        yAxisId="value"
                        orientation="right"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        width={64}
                        stroke={CHART_COLORS.axis}
                        tickFormatter={(value: number) => compactCurrency.format(value)}
                      />
                      <Tooltip
                        cursor={{ fill: "hsl(var(--accent))" }}
                        content={
                          <ChartTooltipCard
                            formatters={{ approvedValue: (value) => money(value) ?? "-" }}
                            footer="Clique para listar as propostas do mês"
                          />
                        }
                      />
                      <Bar yAxisId="count" dataKey="issued" name="Emitidas" fill={CHART_COLORS.issued} radius={[3, 3, 0, 0]} maxBarSize={18} />
                      <Bar yAxisId="count" dataKey="approved" name="Aprovadas" fill={CHART_COLORS.approved} radius={[3, 3, 0, 0]} maxBarSize={18} />
                      <Bar yAxisId="count" dataKey="rejected" name="Reprovadas" fill={CHART_COLORS.rejected} radius={[3, 3, 0, 0]} maxBarSize={18} />
                      <Line
                        yAxisId="value"
                        type="monotone"
                        dataKey="approvedValue"
                        name="Valor aprovado"
                        stroke={CHART_COLORS.value}
                        strokeWidth={2}
                        dot={{ r: 2.5 }}
                        activeDot={{ r: 4 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-1">
              <Panel title="Por status" description="Clique para filtrar a lista">
                <DistributionBars
                  items={data.byStatus.map((item) => ({
                    key: item.key,
                    label: item.label,
                    count: item.count,
                    color: STATUS_COLORS[item.key] ?? "#64748b",
                    to: listHref({ status: [item.key] }),
                  }))}
                />
              </Panel>
              <Panel title="Por etapa" description="Clique para filtrar a lista">
                <DistributionBars
                  items={data.byStage.map((item) => ({
                    key: item.key,
                    label: item.label,
                    count: item.count,
                    color: STAGE_COLORS[item.key] ?? "#64748b",
                    to: listHref({ stage: [item.key] }),
                  }))}
                />
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
            <TopClientsPanel data={data} money={money} listHref={listHref} />
            <TopEquipmentsPanel data={data} money={money} listHref={listHref} />
          </div>

          <FollowUpsPanel data={data} money={money} />

          {showTeam && data.byUser && <TeamPanel data={data} money={money} listHref={listHref} />}
        </div>
      ) : null}
    </div>
  );
};

type Money = (value: number | null | undefined) => string | null;
type ListHref = (patch?: Partial<ProposalFilterState>) => string;

const CommercialKpis = ({
  data,
  money,
  listHref,
}: {
  data: CommercialDashboardDto;
  money: Money;
  listHref: ListHref;
}) => {
  const { kpis, previousKpis: prev } = data;
  const decided = kpis.approved + kpis.rejected;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <KpiCard
        label="Propostas"
        value={formatNumber(kpis.totalProposals)}
        icon={FileText}
        iconClass="bg-amber-50 text-amber-600"
        hint={`${kpis.issued} em aberto · ${kpis.rejected} reprovadas`}
        delta={computeDelta(kpis.totalProposals, prev?.totalProposals)}
        to={listHref()}
      />
      <KpiCard
        label="Aprovadas"
        value={formatNumber(kpis.approved)}
        icon={BadgeCheck}
        iconClass="bg-emerald-50 text-emerald-600"
        hint={`${formatNumber(kpis.totalEquipmentQuantity)} equipamentos no período`}
        delta={computeDelta(kpis.approved, prev?.approved)}
        to={listHref({ status: [2] })}
      />
      <KpiCard
        label="Taxa de conversão"
        value={formatPercent(kpis.conversionRate)}
        icon={Percent}
        iconClass="bg-violet-50 text-violet-600"
        hint={decided ? `${kpis.approved} aprovadas de ${decided} decididas` : "Nenhuma proposta decidida"}
        delta={computeDelta(kpis.conversionRate, prev?.conversionRate, { mode: "points" })}
      />
      <KpiCard
        label="Valor aprovado"
        value={money(kpis.approvedValue) ?? "-"}
        icon={Banknote}
        iconClass="bg-emerald-50 text-emerald-600"
        hint={`de ${money(kpis.totalValue) ?? "-"} emitidos`}
        delta={computeDelta(kpis.approvedValue, prev?.approvedValue)}
        to={listHref({ status: [2] })}
      />
      <KpiCard
        label="Pipeline em aberto"
        value={money(kpis.pipelineValue) ?? "-"}
        icon={TrendingUp}
        iconClass="bg-blue-50 text-blue-600"
        hint={`${kpis.issued} propostas aguardando decisão`}
        delta={computeDelta(kpis.pipelineValue, prev?.pipelineValue)}
        to={listHref({ status: [1] })}
      />
      <KpiCard
        label="Ticket médio"
        value={money(kpis.averageTicket) ?? "-"}
        icon={Receipt}
        iconClass="bg-slate-100 text-slate-700"
        hint="Valor médio por proposta emitida"
        delta={computeDelta(kpis.averageTicket, prev?.averageTicket)}
      />
      <KpiCard
        label="Tempo médio até decisão"
        value={`${formatNumber(kpis.averageDaysToDecision, 1)} dias`}
        icon={Hourglass}
        iconClass="bg-orange-50 text-orange-600"
        hint="Da emissão até aprovação ou reprovação"
        delta={computeDelta(kpis.averageDaysToDecision, prev?.averageDaysToDecision, { invert: true })}
      />
      <KpiCard
        label="Tempo de resposta"
        value={
          typeof kpis.averageResponseDays === "number"
            ? `${formatNumber(kpis.averageResponseDays, 1)} dias`
            : "—"
        }
        icon={Timer}
        iconClass="bg-sky-50 text-sky-600"
        hint={
          typeof kpis.averageResponseDays === "number"
            ? "Da solicitação do cliente até a emissão"
            : "Sem data de solicitação no período"
        }
        delta={computeDelta(kpis.averageResponseDays, prev?.averageResponseDays, { invert: true })}
      />
      <KpiCard
        label="Clientes ativos"
        value={formatNumber(kpis.activeClients)}
        icon={Building2}
        iconClass="bg-cyan-50 text-cyan-600"
        hint="Clientes com proposta no período"
        delta={computeDelta(kpis.activeClients, prev?.activeClients)}
      />
    </div>
  );
};

const TopClientsPanel = ({
  data,
  money,
  listHref,
}: {
  data: CommercialDashboardDto;
  money: Money;
  listHref: ListHref;
}) => (
  <Panel title="Top clientes" description="Por valor aprovado no período" flush>
    {data.topClients.length === 0 ? (
      <div className="px-5 pb-3">
        <EmptyState title="Nenhum cliente no período" />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border">
              <th className={thClass}>Cliente</th>
              <th className={cn(thClass, "text-right")}>Propostas</th>
              <th className={thClass}>Conversão</th>
              <th className={cn(thClass, "text-right")}>Valor total</th>
              <th className={cn(thClass, "text-right")}>Aprovado</th>
            </tr>
          </thead>
          <tbody>
            {data.topClients.map((client) => (
              <tr key={client.clientId} className="border-b border-border last:border-0 hover:bg-accent/30">
                <td className={cn(tdClass, "max-w-[220px]")}>
                  <Link
                    to={`/admin/clientes/${client.clientId}`}
                    className="block truncate font-medium underline-offset-2 hover:underline"
                    title="Abrir cliente"
                  >
                    {client.clientName}
                  </Link>
                  <span className="text-[11px] text-muted-foreground">
                    Última proposta {formatDate(client.lastProposalAt)}
                  </span>
                </td>
                <td className={cn(tdClass, "text-right tabular-nums")}>
                  <Link
                    to={listHref({ clientId: client.clientId })}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium hover:bg-accent"
                    title="Ver propostas deste cliente"
                  >
                    {client.proposals}
                    <span className="text-[11px] font-normal text-muted-foreground">({client.approved} apr.)</span>
                  </Link>
                </td>
                <td className={tdClass}>
                  <div className="flex items-center gap-2">
                    <InlineBar value={client.conversionRate} />
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {formatPercent(client.conversionRate)}
                    </span>
                  </div>
                </td>
                <td className={cn(tdClass, "whitespace-nowrap text-right tabular-nums")}>
                  {money(client.totalValue) ?? "-"}
                </td>
                <td className={cn(tdClass, "whitespace-nowrap text-right font-medium tabular-nums")}>
                  {money(client.approvedValue) ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Panel>
);

const TopEquipmentsPanel = ({
  data,
  money,
  listHref,
}: {
  data: CommercialDashboardDto;
  money: Money;
  listHref: ListHref;
}) => (
  <Panel title="Top equipamentos" description="Mais orçados por valor no período" flush>
    {data.topEquipments.length === 0 ? (
      <div className="px-5 pb-3">
        <EmptyState title="Nenhum equipamento orçado no período" />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border">
              <th className={thClass}>Equipamento</th>
              <th className={cn(thClass, "text-right")}>Propostas</th>
              <th className={cn(thClass, "text-right")}>Qtd.</th>
              <th className={cn(thClass, "text-right")}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {data.topEquipments.map((equipment) => (
              <tr key={equipment.equipmentId} className="border-b border-border last:border-0 hover:bg-accent/30">
                <td className={cn(tdClass, "max-w-[260px]")}>
                  <Link
                    to={listHref({ equipmentId: equipment.equipmentId })}
                    className="block truncate font-medium underline-offset-2 hover:underline"
                    title="Ver propostas com este equipamento"
                  >
                    {equipment.equipmentName}
                  </Link>
                  <span className="text-[11px] text-muted-foreground">{equipment.manufacturerName}</span>
                </td>
                <td className={cn(tdClass, "text-right tabular-nums")}>{equipment.proposals}</td>
                <td className={cn(tdClass, "text-right tabular-nums")}>{formatNumber(equipment.quantity)}</td>
                <td className={cn(tdClass, "whitespace-nowrap text-right font-medium tabular-nums")}>
                  {money(equipment.totalValue) ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Panel>
);

const FollowUpsPanel = ({ data, money }: { data: CommercialDashboardDto; money: Money }) => {
  const navigate = useNavigate();

  return (
    <Panel
      title="Follow-ups"
      description="Propostas emitidas aguardando decisão, mais antigas primeiro (independe do período)"
      action={<PanelLink to={proposalListHref({ status: [1] }, { sort: "createdAt" })}>Ver todas</PanelLink>}
      flush
    >
      {data.followUps.length === 0 ? (
        <div className="px-5 pb-3">
          <EmptyState title="Nenhuma proposta aguardando decisão" icon={Clock} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border">
                <th className={thClass}>Proposta</th>
                <th className={thClass}>Cliente</th>
                <th className={thClass}>Contato</th>
                <th className={thClass}>Responsável</th>
                <th className={thClass}>Etapa</th>
                <th className={thClass}>Emissão</th>
                <th className={cn(thClass, "text-right")}>Em aberto</th>
                <th className={cn(thClass, "text-right")}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {data.followUps.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => navigate(`/admin/propostas/${item.id}`)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/30"
                >
                  <td className={cn(tdClass, "whitespace-nowrap font-mono text-xs font-semibold")}>
                    <Link
                      to={`/admin/propostas/${item.id}`}
                      onClick={(event) => event.stopPropagation()}
                      className="underline-offset-2 hover:underline"
                    >
                      {item.displayCode}
                    </Link>
                  </td>
                  <td className={cn(tdClass, "max-w-[200px] truncate font-medium")}>{item.clientName}</td>
                  <td className={cn(tdClass, "text-muted-foreground")}>{item.contactName || "-"}</td>
                  <td className={cn(tdClass, "text-muted-foreground")}>{item.userName || "-"}</td>
                  <td className={cn(tdClass, "whitespace-nowrap text-muted-foreground")}>
                    {getProposalStageLabel(item.stage)}
                  </td>
                  <td className={cn(tdClass, "text-muted-foreground")}>{formatDate(item.createdAt)}</td>
                  <td className={cn(tdClass, "text-right")}>
                    <span
                      className={cn(
                        "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                        daysOpenClass(item.daysOpen),
                      )}
                    >
                      {item.daysOpen} {item.daysOpen === 1 ? "dia" : "dias"}
                    </span>
                  </td>
                  <td className={cn(tdClass, "whitespace-nowrap text-right font-medium tabular-nums")}>
                    {money(proposalValue(item)) ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

const TeamPanel = ({
  data,
  money,
  listHref,
}: {
  data: CommercialDashboardDto;
  money: Money;
  listHref: ListHref;
}) => {
  const rows = data.byUser ?? [];
  return (
    <Panel title="Desempenho da equipe" description="Por responsável pela emissão, no período" flush>
      {rows.length === 0 ? (
        <div className="px-5 pb-3">
          <EmptyState title="Nenhuma proposta emitida no período" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border">
                <th className={thClass}>Responsável</th>
                <th className={cn(thClass, "text-right")}>Propostas</th>
                <th className={cn(thClass, "text-right")}>Aprovadas</th>
                <th className={cn(thClass, "text-right")}>Reprovadas</th>
                <th className={thClass}>Conversão</th>
                <th className={cn(thClass, "text-right")}>Valor total</th>
                <th className={cn(thClass, "text-right")}>Valor aprovado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => (
                <tr key={user.userId} className="border-b border-border last:border-0 hover:bg-accent/30">
                  <td className={cn(tdClass, "font-medium")}>
                    <Link to={listHref({ userId: user.userId })} className="underline-offset-2 hover:underline">
                      {user.userName}
                    </Link>
                  </td>
                  <td className={cn(tdClass, "text-right tabular-nums")}>{user.proposals}</td>
                  <td className={cn(tdClass, "text-right tabular-nums text-emerald-700")}>{user.approved}</td>
                  <td className={cn(tdClass, "text-right tabular-nums text-red-600")}>{user.rejected}</td>
                  <td className={tdClass}>
                    <div className="flex items-center gap-2">
                      <InlineBar value={user.conversionRate} />
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatPercent(user.conversionRate)}
                      </span>
                    </div>
                  </td>
                  <td className={cn(tdClass, "whitespace-nowrap text-right tabular-nums")}>
                    {money(user.totalValue) ?? "-"}
                  </td>
                  <td className={cn(tdClass, "whitespace-nowrap text-right font-medium tabular-nums")}>
                    {money(user.approvedValue) ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

const CommercialSkeleton = () => (
  <div className="space-y-6">
    <KpiGridSkeleton />
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <PanelSkeleton className="xl:col-span-2" rows={7} />
      <PanelSkeleton rows={4} />
    </div>
    <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
      <PanelSkeleton />
      <PanelSkeleton />
    </div>
  </div>
);

export default CommercialDashboard;
