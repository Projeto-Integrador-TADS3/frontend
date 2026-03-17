import AdminLayout from "@/components/AdminLayout";
import { Pencil, Trash2, Eye, ChevronLeft, ChevronRight, Search, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

const equipments = [
  { name: "Servidor Dell R740", manufacturer: "Dell", model: "PowerEdge R740", serial: "ABC-123456", category: "Servidor", status: "Online", statusColor: "bg-emerald-100 text-emerald-700" },
  { name: "Switch Cisco 3850", manufacturer: "Cisco", model: "Catalyst 3850", serial: "CSC-789012", category: "Switch", status: "Online", statusColor: "bg-emerald-100 text-emerald-700" },
  { name: "Storage HP MSA", manufacturer: "HP", model: "MSA 2060", serial: "HPE-345678", category: "Storage", status: "Manutenção", statusColor: "bg-amber-100 text-amber-700" },
  { name: "Roteador Mikrotik", manufacturer: "Mikrotik", model: "CCR1036", serial: "MKT-901234", category: "Roteador", status: "Offline", statusColor: "bg-red-100 text-red-700" },
  { name: "Servidor Lenovo SR650", manufacturer: "Lenovo", model: "ThinkSystem SR650", serial: "LNV-567890", category: "Servidor", status: "Online", statusColor: "bg-emerald-100 text-emerald-700" },
];

const Equipamentos = () => {
  const navigate = useNavigate();

  return (
    <AdminLayout title="Equipamentos">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Equipamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie todos os ativos e equipamentos cadastrados no sistema.
          </p>
        </div>
        <button
          onClick={() => navigate("/admin/equipamentos/novo")}
          className="flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Novo Equipamento
        </button>
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar equipamento..."
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Fabricante</th>
                <th className="px-6 py-4">Modelo</th>
                <th className="px-6 py-4">Nº Série</th>
                <th className="px-6 py-4">Categoria</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {equipments.map((e, i) => (
                <tr key={i} className="border-b border-border last:border-0 transition-colors hover:bg-accent/30">
                  <td className="px-6 py-4 font-medium">{e.name}</td>
                  <td className="px-6 py-4 text-muted-foreground">{e.manufacturer}</td>
                  <td className="px-6 py-4 text-muted-foreground">{e.model}</td>
                  <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{e.serial}</td>
                  <td className="px-6 py-4 text-muted-foreground">{e.category}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${e.statusColor}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">Mostrando 5 de 32 equipamentos</p>
          <div className="flex items-center gap-1">
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            {[1, 2, 3, 4].map((p) => (
              <button
                key={p}
                className={`flex h-8 w-8 items-center justify-center rounded-md text-sm font-medium transition-colors ${
                  p === 1 ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent"
                }`}
              >
                {p}
              </button>
            ))}
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Equipamentos;
