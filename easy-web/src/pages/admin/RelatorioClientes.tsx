import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { ClientDto, ClientReportDto, formatCurrency, getClientReports, getClients } from "@/lib/catalog";

const RelatorioClientes = () => {
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [reports, setReports] = useState<ClientReportDto[]>([]);
  const [clientId, setClientId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    getClients().then(setClients).catch((error) => {
      setErrorMessage(error instanceof Error ? error.message : "Não foi possível carregar clientes.");
    });
  }, []);

  useEffect(() => {
    setIsLoading(true);
    setErrorMessage("");
    getClientReports({ clientId: clientId || undefined, from: from || undefined, to: to || undefined })
      .then(setReports)
      .catch((error) => setErrorMessage(error instanceof Error ? error.message : "Não foi possível carregar o relatório."))
      .finally(() => setIsLoading(false));
  }, [clientId, from, to]);

  const totals = useMemo(() => ({
    spent: reports.reduce((sum, report) => sum + report.totalSpent, 0),
    sent: reports.reduce((sum, report) => sum + report.sentProposals, 0),
    approved: reports.reduce((sum, report) => sum + report.approvedProposals, 0),
    averageTime: reports.length ? reports.reduce((sum, report) => sum + report.averageTimeDays, 0) / reports.length : 0,
  }), [reports]);

  return (
    <AdminLayout title="Relatório por cliente">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Relatório por cliente</h1>
        <p className="mt-1 text-sm text-muted-foreground">Acompanhe gasto, tempo médio e conversão de propostas.</p>
      </div>

      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-3">
        <select value={clientId} onChange={(event) => setClientId(event.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none">
          <option value="">Todos os clientes</option>
          {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
        </select>
        <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none" aria-label="Data inicial" />
        <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none" aria-label="Data final" />
      </div>

      {errorMessage && <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{errorMessage}</p>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total gasto", formatCurrency(totals.spent)],
          ["Propostas enviadas", String(totals.sent)],
          ["Propostas aprovadas", String(totals.approved)],
          ["Tempo médio", `${totals.averageTime.toFixed(1)} dias`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 font-heading text-2xl font-bold">{isLoading ? "..." : value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="pb-3 pr-4">Cliente</th><th className="pb-3 pr-4">Gasto</th><th className="pb-3 pr-4">Tempo médio</th><th className="pb-3 pr-4">Enviadas</th><th className="pb-3 pr-4">Aprovadas</th><th className="pb-3">Conversão</th>
            </tr></thead>
            <tbody>
              {!isLoading && reports.map((report) => (
                <tr key={report.clientId} className="border-b border-border last:border-0">
                  <td className="py-3 pr-4 font-medium">{report.clientName}</td>
                  <td className="py-3 pr-4">{formatCurrency(report.totalSpent)}</td>
                  <td className="py-3 pr-4">{report.averageTimeDays.toFixed(1)} dias</td>
                  <td className="py-3 pr-4">{report.sentProposals}</td>
                  <td className="py-3 pr-4">{report.approvedProposals}</td>
                  <td className="py-3">{report.approvalRate.toFixed(1)}%</td>
                </tr>
              ))}
              {!isLoading && reports.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Nenhum dado encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default RelatorioClientes;
