import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { useAuth } from "@/contexts/AuthContext";
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarDays,
  FileText,
  Monitor,
  PackageCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ClientDto,
  DashboardSummaryDto,
  EquipmentDto,
  formatCurrency,
  getClients,
  getDashboardSummary,
  getEquipments,
  getHealthCheck,
  getProposalStatusClass,
  getProposalStatusLabel,
  getProposals,
  getServices,
  getSystemStatus,
  getUserById,
  ProposalDto,
  ServiceDto,
  SystemStatusDto,
  UserDto,
} from "@/lib/catalog";
import { isEngenheiro } from "@/lib/roles";

type ProposalItemsPayload = ProposalDto["items"] | { $values?: ProposalDto["items"] };

const getProposalItems = (proposal: ProposalDto) => {
  const items = proposal.items as ProposalItemsPayload;
  return Array.isArray(items) ? items : items?.$values ?? [];
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const shortId = (id: string) => id.slice(0, 8).toUpperCase();

const chartColors = ["#f59e0b", "#10b981", "#ef4444", "#64748b", "#2563eb"];

const Dashboard = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const role = session?.user.role;
  const [proposals, setProposals] = useState<ProposalDto[]>([]);
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [usersById, setUsersById] = useState<Record<string, UserDto>>({});
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummaryDto | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatusDto | null>(null);
  const [healthStatus, setHealthStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const displayPrice = (value: number) => (isEngenheiro(role) ? "—" : formatCurrency(value));

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getProposals(),
      getClients(),
      getEquipments({ includeInactive: true }),
      getServices(),
      getDashboardSummary().catch(() => null),
      getHealthCheck().catch(() => null),
      getSystemStatus().catch(() => null),
    ])
      .then(async ([
        proposalItems,
        clientItems,
        equipmentItems,
        serviceItems,
        summary,
        health,
        status,
      ]) => {
        const userIds = [...new Set(proposalItems.map((proposal) => proposal.userId))].filter(Boolean);
        const users = await Promise.all(
          userIds.map((userId) => getUserById(userId).catch(() => null)),
        );

        if (!isMounted) {
          return;
        }

        setProposals(proposalItems);
        setClients(clientItems);
        setEquipments(equipmentItems);
        setServices(serviceItems);
        setDashboardSummary(summary);
        setHealthStatus(health?.status ?? "");
        setSystemStatus(status);
        setUsersById(
          users.reduce<Record<string, UserDto>>((acc, user) => {
            if (user) {
              acc[user.id] = user;
            }
            return acc;
          }, {}),
        );
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Não foi possível carregar o painel.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const clientById = useMemo(
    () => new Map(clients.map((client) => [client.id, client])),
    [clients],
  );

  const totalRevenue = proposals.reduce((sum, proposal) => sum + proposal.totalPrice, 0);
  const activeEquipments = equipments.filter((equipment) => equipment.isActive).length;
  const issued = proposals.filter((proposal) => Number(proposal.status) === 1).length;
  const approved = proposals.filter((proposal) => Number(proposal.status) === 2).length;
  const rejected = proposals.filter((proposal) => Number(proposal.status) === 3).length;
  const approvedRevenue = proposals
    .filter((proposal) => Number(proposal.status) === 2)
    .reduce((sum, proposal) => sum + proposal.totalPrice, 0);
  const averageTicket = proposals.length ? totalRevenue / proposals.length : 0;
  const internalServices = services.filter((service) => Number(service.type) === 1).length;
  const externalServices = services.filter((service) => Number(service.type) === 2).length;
  const maxStatusCount = Math.max(issued, approved, rejected, 1);
  const recentProposals = dashboardSummary?.recentProposals ?? [];
  const statusChartData =
    dashboardSummary?.statusBreakdown.map((item) => ({
      name: getProposalStatusLabel(item.status),
      value: item.count,
      revenue: item.revenue,
    })) ??
    [
      { name: "Emitidas", value: issued, revenue: 0 },
      { name: "Aprovadas", value: approved, revenue: approvedRevenue },
      { name: "Reprovadas", value: rejected, revenue: 0 },
    ];
  const monthlyRevenueData = dashboardSummary?.monthlyRevenue ?? [];
  const manufacturerData = dashboardSummary?.equipmentsByManufacturer ?? [];
  const proposalRows =
    recentProposals.length > 0
      ? recentProposals.map((proposal) => ({
          id: proposal.id,
          clientName: proposal.clientName || `Cliente ${shortId(proposal.clientId)}`,
          userName: proposal.userName || shortId(proposal.userId),
          totalPrice: proposal.totalPrice,
          status: proposal.status,
          itemsCount: proposal.itemsCount,
        }))
      : proposals.slice(0, 8).map((proposal) => {
          const client = clientById.get(proposal.clientId);
          const user = usersById[proposal.userId];

          return {
            id: proposal.id,
            clientName: client?.name ?? `Cliente ${shortId(proposal.clientId)}`,
            userName: user?.name ?? shortId(proposal.userId),
            totalPrice: proposal.totalPrice,
            status: proposal.status,
            itemsCount: getProposalItems(proposal).length,
          };
        });
  const conversionRate = dashboardSummary?.totalProposals
    ? Math.round((dashboardSummary.approvedProposals / dashboardSummary.totalProposals) * 100)
    : proposals.length
    ? Math.round((approved / proposals.length) * 100)
    : 0;

  const metrics = [
    {
      label: "Valor em propostas",
      value: displayPrice(dashboardSummary?.totalRevenue ?? totalRevenue),
      hint: "Total emitido no catálogo comercial",
      icon: TrendingUp,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Receita aprovada",
      value: displayPrice(dashboardSummary?.approvedRevenue ?? approvedRevenue),
      hint: `${conversionRate}% de conversão sobre propostas`,
      icon: Banknote,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Propostas",
      value: String(dashboardSummary?.totalProposals ?? proposals.length),
      hint: `${dashboardSummary?.issuedProposals ?? issued} emitidas agora`,
      icon: FileText,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Clientes",
      value: String(dashboardSummary?.totalClients ?? clients.length),
      hint: `Ticket médio ${displayPrice(dashboardSummary?.averageTicket ?? averageTicket)}`,
      icon: Users,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Equipamentos ativos",
      value: `${dashboardSummary?.activeEquipments ?? activeEquipments}/${
        dashboardSummary?.totalEquipments ?? equipments.length
      }`,
      hint: `${dashboardSummary?.totalServices ?? services.length} serviços cadastrados`,
      icon: Monitor,
      color: "bg-cyan-50 text-cyan-600",
    },
    {
      label: "Serviços externos",
      value: String(dashboardSummary?.externalServices ?? externalServices),
      hint: `${dashboardSummary?.internalServices ?? internalServices} internos disponíveis`,
      icon: PackageCheck,
      color: "bg-slate-100 text-slate-700",
    },
  ];

  const statusSummary = [
    { label: "Emitidas", value: dashboardSummary?.issuedProposals ?? issued, status: 1 },
    { label: "Aprovadas", value: dashboardSummary?.approvedProposals ?? approved, status: 2 },
    { label: "Reprovadas", value: dashboardSummary?.rejectedProposals ?? rejected, status: 3 },
  ];

  return (
    <AdminLayout title="Painel Principal">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Visão Geral</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dados operacionais carregados diretamente da API.
          </p>
        </div>
        {!isEngenheiro(role) && (
          <button
            onClick={() => navigate("/propostas")}
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Nova Proposta
          </button>
        )}
      </div>

      {errorMessage && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-xl border border-border bg-card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${metric.color}`}>
              <metric.icon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{metric.label}</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {isLoading ? "..." : metric.value}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{metric.hint}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_0.9fr]">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Propostas por Status</h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-[140px_1fr]">
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusChartData} dataKey="value" innerRadius={38} outerRadius={58}>
                    {statusChartData.map((entry, index) => (
                      <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name, item) => [
                      `${value} propostas`,
                      `${name} - ${displayPrice(Number(item.payload.revenue ?? 0))}`,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4">
              {statusSummary.map((item) => (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium">{item.label}</span>
                    <span className="text-muted-foreground">{item.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-accent">
                    <div
                      className={`h-2 rounded-full ${getProposalStatusClass(item.status)
                        .split(" ")
                        .find((className) => className.startsWith("bg-"))}`}
                      style={{ width: `${(item.value / maxStatusCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-heading text-base font-semibold">Receita Mensal</h3>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="h-52">
            {monthlyRevenueData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg bg-accent/30 text-sm text-muted-foreground">
                Sem histórico suficiente
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyRevenueData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
                  <Tooltip formatter={(value) => displayPrice(Number(value))} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Status da API</h3>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">{healthStatus || "Indisponível"}</p>
                <p className="text-xs text-muted-foreground">Health check</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-accent/40 p-3 text-xs">
              <div>
                <p className="text-muted-foreground">Ambiente</p>
                <p className="font-semibold">{systemStatus?.environment ?? "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Banco</p>
                <p className="font-semibold">{systemStatus?.databaseStatus ?? "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Versão</p>
                <p className="font-semibold">{systemStatus?.version ?? "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Serviços</p>
                <p className="font-semibold">{services.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Equipamentos por Fabricante</h3>
          <div className="mt-5 h-64">
            {manufacturerData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg bg-accent/30 text-sm text-muted-foreground">
                Sem fabricantes para comparar
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={manufacturerData} layout="vertical" margin={{ left: 12, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
                  <YAxis
                    type="category"
                    dataKey="manufacturerName"
                    width={110}
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />
                  <Tooltip />
                  <Bar dataKey="totalEquipments" name="Total" fill="#2563eb" radius={[0, 6, 6, 0]} />
                  <Bar dataKey="activeEquipments" name="Ativos" fill="#10b981" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Carteira de Serviços</h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Total",
                value: dashboardSummary?.totalServices ?? services.length,
                detail: "Itens ofertados",
              },
              {
                label: "Internos",
                value: dashboardSummary?.internalServices ?? internalServices,
                detail: "Execução interna",
              },
              {
                label: "Externos",
                value: dashboardSummary?.externalServices ?? externalServices,
                detail: "Atendimento externo",
              },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border bg-background p-4">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="mt-1 font-heading text-2xl font-bold">{isLoading ? "..." : item.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-lg bg-accent/40 p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Cobertura ativa do catálogo</span>
              <span className="text-muted-foreground">
                {dashboardSummary?.totalEquipments || equipments.length
                  ? Math.round(
                      ((dashboardSummary?.activeEquipments ?? activeEquipments) /
                        (dashboardSummary?.totalEquipments ?? equipments.length)) *
                        100,
                    )
                  : 0}
                %
              </span>
            </div>
            <div className="h-2 rounded-full bg-background">
              <div
                className="h-2 rounded-full bg-emerald-500"
                style={{
                  width: `${
                    dashboardSummary?.totalEquipments || equipments.length
                      ? ((dashboardSummary?.activeEquipments ?? activeEquipments) /
                          (dashboardSummary?.totalEquipments ?? equipments.length)) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-base font-semibold">Propostas</h3>
          <button
            type="button"
            onClick={() => navigate("/admin/propostas")}
            className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Ver tudo <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 pr-4">Cliente</th>
                <th className="pb-3 pr-4">Valor</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Responsável</th>
                <th className="pb-3">Itens</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="py-8 text-center text-muted-foreground" colSpan={5}>
                    Carregando propostas...
                  </td>
                </tr>
              )}

              {!isLoading && proposalRows.length === 0 && (
                <tr>
                  <td className="py-8 text-center text-muted-foreground" colSpan={5}>
                    Nenhuma proposta encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                proposalRows.map((proposal) => {
                  return (
                    <tr
                      key={proposal.id}
                      onClick={() => navigate(`/admin/propostas/${proposal.id}`)}
                      className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                            {getInitials(proposal.clientName) || "CL"}
                          </div>
                          <span className="font-medium">{proposal.clientName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 font-medium">
                        {displayPrice(proposal.totalPrice)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getProposalStatusClass(
                            proposal.status,
                          )}`}
                        >
                          {getProposalStatusLabel(proposal.status)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-muted-foreground">
                        {proposal.userName}
                      </td>
                      <td className="py-3.5 text-muted-foreground">
                        {proposal.itemsCount}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
