import AdminLayout from "@/components/AdminLayout";
import { TrendingUp, FileText, Users, Wifi, ArrowRight, Download } from "lucide-react";
import { useNavigate } from "react-router-dom";

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const metrics = [
  { label: "Total Revenue", value: "$128,430", change: "+12.5%", icon: TrendingUp, color: "bg-blue-50 text-blue-600" },
  { label: "Active Proposals", value: "42", change: "+5.2%", icon: FileText, color: "bg-emerald-50 text-emerald-600" },
  { label: "New Clients", value: "12", change: "+3.1%", icon: Users, color: "bg-purple-50 text-purple-600" },
  { label: "Equipment Status", value: "95% Online", status: "Optimal", icon: Wifi, color: "bg-amber-50 text-amber-600" },
];

const activities = [
  { text: "New proposal approved", detail: "Quantum Dynamics Ltd. • 2h ago", color: "bg-blue-500" },
  { text: "Invoice paid", detail: "Project Alpha • 5h ago", color: "bg-emerald-500" },
  { text: "Maintenance alert", detail: "Node-04 requires update • 8h ago", color: "bg-amber-500" },
  { text: "User role updated", detail: "Sarah Jenkins • Yesterday", color: "bg-purple-500" },
];

const proposals = [
  { client: "TechDelta Systems", initials: "TD", value: "$45,000", status: "EM ANÁLISE", responsible: "Michael S.", date: "Oct 12, 2023" },
  { client: "Innovatech Corp", initials: "IC", value: "$32,500", status: "APROVADA", responsible: "Ana R.", date: "Oct 10, 2023" },
  { client: "DataFlow Inc", initials: "DF", value: "$18,200", status: "PENDENTE", responsible: "Carlos M.", date: "Oct 8, 2023" },
];

const statusColors: Record<string, string> = {
  "EM ANÁLISE": "bg-amber-100 text-amber-700",
  "APROVADA": "bg-emerald-100 text-emerald-700",
  "PENDENTE": "bg-blue-100 text-blue-700",
};

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];
const barHeights = [45, 60, 50, 75, 65, 85];

const Dashboard = () => {
  const navigate = useNavigate();

  return (
    <AdminLayout title="Painel Principal">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Visão Geral</h1>
          <p className="mt-1 text-sm text-muted-foreground">Principais métricas e dados operacionais de hoje.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent">
            <Download className="h-4 w-4" />
            Baixar Relatório
          </button>
          <button
            onClick={() => navigate("/propostas")}
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Nova Proposta
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${m.color}`}>
                <m.icon className="h-5 w-5" />
              </div>
              {m.change && <span className="text-xs font-medium text-emerald-600">{m.change}</span>}
              {m.status && <span className="text-xs font-medium text-emerald-600">{m.status}</span>}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{m.label}</p>
            <p className="mt-1 font-heading text-2xl font-bold">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Chart + Activity */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Chart */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-heading text-base font-semibold">Taxa de Conversão</h3>
              <p className="text-xs text-muted-foreground">Last 6 months performance</p>
            </div>
            <div className="text-right">
              <p className="font-heading text-2xl font-bold">68%</p>
              <p className="text-xs text-emerald-600">+4% vs Prev</p>
            </div>
          </div>
          <div className="flex items-end justify-between gap-2 pt-4" style={{ height: 120 }}>
            {months.map((m, i) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-2">
                <div
                  className="w-full rounded-md bg-foreground/10 transition-all hover:bg-foreground/20"
                  style={{ height: barHeights[i] }}
                />
                <span className="text-[10px] font-medium text-muted-foreground">{m}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 font-heading text-base font-semibold">Atividade Recente</h3>
          <div className="space-y-4">
            {activities.map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.color}`} />
                <div>
                  <p className="text-sm font-medium">{a.text}</p>
                  <p className="text-xs text-muted-foreground">{a.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="mt-5 flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Ver todas as atividades <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Proposals table */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-base font-semibold">Propostas Abertas</h3>
          <button className="text-sm font-medium text-muted-foreground hover:text-foreground">Ver tudo</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 pr-4">Cliente</th>
                <th className="pb-3 pr-4">Valor</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Responsável</th>
                <th className="pb-3">Prazo</th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold">{p.initials}</div>
                      <span className="font-medium">{p.client}</span>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 font-medium">{p.value}</td>
                  <td className="py-3.5 pr-4">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[p.status]}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 text-muted-foreground">{p.responsible}</td>
                  <td className="py-3.5 text-muted-foreground">{p.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
