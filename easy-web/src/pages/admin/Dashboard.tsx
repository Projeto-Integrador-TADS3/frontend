import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Activity, ArrowRight, FileText, Monitor, TrendingUp, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  ClientDto,
  EquipmentDto,
  formatCurrency,
  getClients,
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

const Dashboard = () => {
  const navigate = useNavigate();
  const [proposals, setProposals] = useState<ProposalDto[]>([]);
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [usersById, setUsersById] = useState<Record<string, UserDto>>({});
  const [systemStatus, setSystemStatus] = useState<SystemStatusDto | null>(null);
  const [healthStatus, setHealthStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getProposals(),
      getClients(),
      getEquipments({ includeInactive: true }),
      getServices(),
      getHealthCheck().catch(() => null),
      getSystemStatus().catch(() => null),
    ])
      .then(async ([proposalItems, clientItems, equipmentItems, serviceItems, health, status]) => {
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
            error instanceof Error ? error.message : "Nao foi possivel carregar o painel.",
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
  const maxStatusCount = Math.max(issued, approved, rejected, 1);

  const metrics = [
    {
      label: "Valor em propostas",
      value: formatCurrency(totalRevenue),
      icon: TrendingUp,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Propostas",
      value: String(proposals.length),
      icon: FileText,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Clientes",
      value: String(clients.length),
      icon: Users,
      color: "bg-purple-50 text-purple-600",
    },
    {
      label: "Equipamentos ativos",
      value: `${activeEquipments}/${equipments.length}`,
      icon: Monitor,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  const statusSummary = [
    { label: "Emitidas", value: issued, status: 1 },
    { label: "Aprovadas", value: approved, status: 2 },
    { label: "Reprovadas", value: rejected, status: 3 },
  ];

  return (
    <AdminLayout title="Painel Principal">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Visao Geral</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dados operacionais carregados diretamente da API.
          </p>
        </div>
        <button
          onClick={() => navigate("/propostas")}
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          Nova Proposta
        </button>
      </div>

      {errorMessage && (
        <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-xl border border-border bg-card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${metric.color}`}>
              <metric.icon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{metric.label}</p>
            <p className="mt-1 font-heading text-2xl font-bold">
              {isLoading ? "..." : metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Propostas por Status</h3>
          <div className="mt-5 space-y-4">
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

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-heading text-base font-semibold">Status da API</h3>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">{healthStatus || "Indisponivel"}</p>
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
                <p className="text-muted-foreground">Versao</p>
                <p className="font-semibold">{systemStatus?.version ?? "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Servicos</p>
                <p className="font-semibold">{services.length}</p>
              </div>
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
                <th className="pb-3 pr-4">Responsavel</th>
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

              {!isLoading && proposals.length === 0 && (
                <tr>
                  <td className="py-8 text-center text-muted-foreground" colSpan={5}>
                    Nenhuma proposta encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                proposals.slice(0, 5).map((proposal) => {
                  const client = clientById.get(proposal.clientId);
                  const user = usersById[proposal.userId];
                  const clientName = client?.name ?? `Cliente ${shortId(proposal.clientId)}`;

                  return (
                    <tr
                      key={proposal.id}
                      onClick={() => navigate(`/admin/propostas/${proposal.id}`)}
                      className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                            {getInitials(clientName) || "CL"}
                          </div>
                          <span className="font-medium">{clientName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 font-medium">
                        {formatCurrency(proposal.totalPrice)}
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
                        {user?.name ?? shortId(proposal.userId)}
                      </td>
                      <td className="py-3.5 text-muted-foreground">
                        {getProposalItems(proposal).length}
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
