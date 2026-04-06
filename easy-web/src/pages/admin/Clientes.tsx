import AdminLayout from "@/components/AdminLayout";
import { Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";

const users = [
  {
    initials: "RS",
    name: "Ricardo Silva",
    email: "ricardo@easy.com",
    role: "Admin",
    roleColor: "bg-foreground text-background",
  },
  {
    initials: "AO",
    name: "Ana Oliveira",
    email: "ana.comercial@easy.com",
    role: "Comercial",
    roleColor: "bg-emerald-100 text-emerald-700",
  },
  {
    initials: "CS",
    name: "Carlos Santos",
    email: "carlos.eng@easy.com",
    role: "Engenheiro",
    roleColor: "bg-blue-100 text-blue-700",
  },
  {
    initials: "MC",
    name: "Mariana Costa",
    email: "mariana@easy.com",
    role: "Comercial",
    roleColor: "bg-emerald-100 text-emerald-700",
  },
];

const Clientes = () => {
  return (
    <AdminLayout title="Gestão de Usuários">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Usuários do Sistema
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie as permissões e contas dos usuários da plataforma.
          </p>
        </div>
        <button className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90">
          Adicionar Usuário
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Perfil</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr
                  key={i}
                  className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                        {u.initials}
                      </div>
                      <span className="font-medium">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{u.email}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${u.roleColor}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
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
          <p className="text-xs text-muted-foreground">
            Mostrando 4 de 24 usuários
          </p>
          <div className="flex items-center gap-1">
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                className={`flex h-8 w-8 items-center justify-center rounded-md text-sm font-medium transition-colors ${
                  p === 1
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-accent"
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

export default Clientes;
