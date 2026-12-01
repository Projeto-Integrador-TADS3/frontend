import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock, FileText, Percent, Search, Timer, Trophy } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import {
  ChartTooltipCard,
  DistributionBars,
  EmptyState,
  ErrorBanner,
  InlineBar,
  KpiCard,
  KpiGridSkeleton,
  Panel,
  PanelSkeleton,
  tdClass,
  thClass,
} from "@/components/dashboard/DashboardUI";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  type AnalyticsPeriod,
  type AnalyticsRange,
  formatDate,
  getAverageDealTime,
  getClientReport,
  getProposalsByStatus,
  getRevenueByPeriod,
  getServiceTypeLabel,
  getTopClients,
  getTopServices,
} from "@/lib/catalog";
import { CHART_COLORS } from "@/lib/dashboard-metrics";
import { RANGE_OPTIONS, type RangePreset, rangeFromPreset } from "@/lib/analytics-range";

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: "day", label: "Dia" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mês" },
];

const STATUS_COLORS: Record<number, string> = {
  1: CHART_COLORS.issued,
  2: CHART_COLORS.approved,
  3: CHART_COLORS.rejected,
};

const days = (value?: number | null) =>
  value === null || value === undefined
    ? "—"
    : `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${value === 1 ? "dia" : "dias"}`;

const selectClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground";

const Relatorios = () => {
  const { canSeePrices, money } = useCanSeePrices();
  const [preset, setPreset] = useState<RangePreset>("12m");
  const [period, setPeriod] = useState<AnalyticsPeriod>("month");
  const [search, setSearch] = useState("");
  const range = useMemo(() => rangeFromPreset(preset), [preset]);

  const report = useQuery({ queryKey: ["reports", "clients", range], queryFn: () => getClientReport(range) });
  const byStatus = useQuery({ queryKey: ["analytics", "status", range], queryFn: () => getProposalsByStatus(range) });
  const revenue = useQuery({
    queryKey: ["analytics", "revenue", period, range],
    queryFn: () => getRevenueByPeriod(period, range),
  });
  const topClients = useQuery({ queryKey: ["analytics", "top-clients", range], queryFn: () => getTopClients(range) });
  const topServices = useQuery({ queryKey: ["analytics", "top-services", range], queryFn: () => getTopServices(range) });
  const dealTime = useQuery({ queryKey: ["analytics", "deal-time", range], queryFn: () => getAverageDealTime(range) });

  const filteredReport = useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = report.data ?? [];
    return term
      ? rows.filter((row) => row.clientName.toLowerCase().includes(term) || row.cnpj.includes(term))
      : rows;
  }, [report.data, search]);

  const statusTotal = (byStatus.data ?? []).reduce((sum, item) => sum + item.count, 0);
  const approved = byStatus.data?.find((item) => item.status === 2);
  const rejected = byStatus.data?.find((item) => item.status === 3);
  const decided = (approved?.count ?? 0) + (rejected?.count ?? 0);
  const conversion = decided ? Math.round(((approved?.count ?? 0) / decided) * 100) : null;

  const rangeLabel = RANGE_OPTIONS.find((option) => option.value === preset)?.label ?? "";

  return (
    <AdminLayout title="Relatórios">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold">Relatórios</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Desempenho por cliente e indicadores de propostas · {rangeLabel.toLowerCase()} · datas pela emissão
            </p>
          </div>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Período
            <select
              aria-label="Período do relatório"
              value={preset}
              onChange={(event) => setPreset(event.target.value as RangePreset)}
              className={selectClass}
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <Tabs defaultValue="clientes">
          <TabsList>
            <TabsTrigger value="clientes">Por cliente</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="clientes" className="mt-4">
            <Panel
              title="Relatório por cliente"
              description={
                canSeePrices
                  ? "Propostas, aprovação, tempo médio até a decisão e valor aprovado de cada cliente"
                  : "Propostas, aprovação e tempo médio até a decisão de cada cliente"
              }
              flush
              action={
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5">
                  <Search className="h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar cliente ou CNPJ..."
                    className="w-48 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                </div>
              }
            >
              <ErrorBanner error={report.error} fallback="Não foi possível carregar o relatório." />
              {report.isLoading ? (
                <PanelSkeleton className="mx-5" rows={6} />
              ) : filteredReport.length === 0 ? (
                <EmptyState title={search ? "Nenhum cliente encontrado" : "Sem propostas no período"} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className={thClass}>Cliente</th>
                        <th className={`${thClass} text-right`}>Propostas</th>
                        <th className={`${thClass} text-right`}>Aprovadas</th>
                        <th className={`${thClass} text-right`}>Reprovadas</th>
                        <th className={thClass}>Aprovação</th>
                        <th className={`${thClass} text-right`}>Tempo médio</th>
                        {canSeePrices && <th className={`${thClass} text-right`}>Valor aprovado</th>}
                        <th className={thClass}>Última proposta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReport.map((row) => (
                        <tr key={row.clientId} className="border-b border-border last:border-0 hover:bg-accent/40">
                          <td className={tdClass}>
                            <Link to={`/admin/clientes/${row.clientId}`} className="font-medium hover:underline">
                              {row.clientName}
                            </Link>
                            <p className="text-xs text-muted-foreground">{row.cnpj}</p>
                          </td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.totalProposals}</td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.approvedProposals}</td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.rejectedProposals}</td>
                          <td className={tdClass}>
                            <div className="flex items-center gap-2">
                              <InlineBar value={row.approvalRate} />
                              <span className="tabular-nums text-xs">
                                {row.approvalRate.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
                              </span>
                            </div>
                          </td>
                          <td className={`${tdClass} text-right tabular-nums`}>
                            {row.approvedProposals + row.rejectedProposals > 0 ? days(row.averageTimeDays) : "—"}
                          </td>
                          {canSeePrices && (
                            <td className={`${tdClass} text-right font-medium tabular-nums`}>
                              {money(row.totalSpent) ?? "—"}
                            </td>
                          )}
                          <td className={`${tdClass} text-muted-foreground`}>{formatDate(row.lastProposalAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </TabsContent>

          <TabsContent value="analytics" className="mt-4 space-y-6">
            {byStatus.isLoading || dealTime.isLoading ? (
              <KpiGridSkeleton count={4} />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Propostas"
                  value={statusTotal}
                  icon={FileText}
                  iconClass="bg-amber-50 text-amber-600"
                  hint={canSeePrices ? `${money(approved?.totalValue) ?? "—"} aprovados` : undefined}
                />
                <KpiCard
                  label="Taxa de conversão"
                  value={conversion === null ? "—" : `${conversion}%`}
                  icon={Percent}
                  iconClass="bg-violet-50 text-violet-600"
                  hint={`${approved?.count ?? 0} aprovadas de ${decided} decididas`}
                />
                <KpiCard
                  label="Tempo médio até aprovação"
                  value={days(dealTime.data?.averageDays)}
                  icon={Timer}
                  iconClass="bg-sky-50 text-sky-600"
                  hint={`Mediana ${days(dealTime.data?.medianDays)} · ${dealTime.data?.approvedCount ?? 0} aprovadas`}
                />
                <KpiCard
                  label="Mais rápida / mais lenta"
                  value={`${days(dealTime.data?.minDays)} / ${days(dealTime.data?.maxDays)}`}
                  icon={Clock}
                  iconClass="bg-slate-100 text-slate-700"
                  hint="Da emissão até a aprovação"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <Panel
                title={canSeePrices ? "Faturamento aprovado" : "Aprovações"}
                description={
                  canSeePrices ? "Valor das propostas aprovadas, pela data de aprovação" : "Propostas aprovadas, pela data de aprovação"
                }
                className="xl:col-span-2"
                action={
                  <select
                    aria-label="Agrupar por"
                    value={period}
                    onChange={(event) => setPeriod(event.target.value as AnalyticsPeriod)}
                    className={selectClass}
                  >
                    {PERIOD_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                }
              >
                <ErrorBanner error={revenue.error} fallback="Não foi possível carregar o faturamento." />
                {revenue.isLoading ? (
                  <PanelSkeleton rows={6} />
                ) : (revenue.data ?? []).every((row) => row.approvedCount === 0) ? (
                  <EmptyState title="Nenhuma aprovação no período" className="h-72" />
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenue.data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={CHART_COLORS.axis} />
                        <YAxis
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          width={canSeePrices ? 72 : 32}
                          stroke={CHART_COLORS.axis}
                          tickFormatter={(value: number) =>
                            canSeePrices
                              ? value.toLocaleString("pt-BR", { notation: "compact", style: "currency", currency: "BRL" })
                              : String(value)
                          }
                        />
                        <Tooltip
                          cursor={{ fill: "hsl(var(--accent))" }}
                          content={<ChartTooltipCard formatters={{ revenue: (value) => money(value) ?? "—" }} />}
                        />
                        {canSeePrices ? (
                          <Bar dataKey="revenue" name="Faturamento" fill={CHART_COLORS.value} radius={[3, 3, 0, 0]} maxBarSize={28} />
                        ) : (
                          <Bar dataKey="approvedCount" name="Aprovadas" fill={CHART_COLORS.approved} radius={[3, 3, 0, 0]} maxBarSize={28} />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>

              <Panel title="Por status" description="Propostas emitidas no período">
                {byStatus.isLoading ? (
                  <PanelSkeleton rows={3} />
                ) : (
                  <DistributionBars
                    items={(byStatus.data ?? []).map((item) => ({
                      key: item.status,
                      label: canSeePrices && money(item.totalValue) ? `${item.label} · ${money(item.totalValue)}` : item.label,
                      count: item.count,
                      color: STATUS_COLORS[item.status] ?? CHART_COLORS.axis,
                    }))}
                  />
                )}
              </Panel>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Panel title="Principais clientes" description="Por propostas aprovadas" flush>
                {topClients.isLoading ? (
                  <PanelSkeleton className="mx-5" rows={5} />
                ) : (topClients.data ?? []).length === 0 ? (
                  <EmptyState title="Sem clientes no período" />
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className={thClass}>Cliente</th>
                        <th className={`${thClass} text-right`}>Propostas</th>
                        <th className={`${thClass} text-right`}>Aprovadas</th>
                        {canSeePrices && <th className={`${thClass} text-right`}>Valor aprovado</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {(topClients.data ?? []).map((row, index) => (
                        <tr key={row.clientId} className="border-b border-border last:border-0">
                          <td className={tdClass}>
                            <span className="flex items-center gap-2">
                              {index === 0 && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
                              <Link to={`/admin/clientes/${row.clientId}`} className="font-medium hover:underline">
                                {row.clientName}
                              </Link>
                            </span>
                          </td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.proposalCount}</td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.approvedCount}</td>
                          {canSeePrices && (
                            <td className={`${tdClass} text-right font-medium tabular-nums`}>
                              {money(row.approvedRevenue) ?? "—"}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>

              <Panel title="Serviços mais vendidos" description="Por quantidade em propostas do período" flush>
                {topServices.isLoading ? (
                  <PanelSkeleton className="mx-5" rows={5} />
                ) : (topServices.data ?? []).length === 0 ? (
                  <EmptyState title="Sem serviços no período" />
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className={thClass}>Serviço</th>
                        <th className={`${thClass} text-right`}>Qtd.</th>
                        <th className={`${thClass} text-right`}>
                          <CheckCircle2 className="inline h-3.5 w-3.5" aria-label="Aprovadas" />
                        </th>
                        {canSeePrices && <th className={`${thClass} text-right`}>Valor aprovado</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {(topServices.data ?? []).map((row) => (
                        <tr key={row.serviceId} className="border-b border-border last:border-0">
                          <td className={tdClass}>
                            <p className="font-medium">{row.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {getServiceTypeLabel(row.type)} · {row.proposalCount}{" "}
                              {row.proposalCount === 1 ? "proposta" : "propostas"}
                            </p>
                          </td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.quantity}</td>
                          <td className={`${tdClass} text-right tabular-nums`}>{row.approvedCount}</td>
                          {canSeePrices && (
                            <td className={`${tdClass} text-right font-medium tabular-nums`}>
                              {money(row.approvedValue) ?? "—"}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default Relatorios;
