import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import { Search, HelpCircle, LayoutDashboard, FileText, Users, Monitor, LogOut, Factory, Wrench, ShieldAlert, History, Building2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isEngenheiro, isAdmin, ROLES } from "@/lib/roles";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
}

const navItems = [
  { label: "Painel", icon: LayoutDashboard, to: "/admin" },
  { label: "Propostas", icon: FileText, to: "/admin/propostas" },
  { label: "Clientes", icon: Users, to: "/admin/clientes" },
  { label: "Fabricantes", icon: Factory, to: "/admin/fabricantes" },
  { label: "Organismos e Laboratórios", icon: Building2, to: "/admin/organismos" },
  { label: "Análises Críticas", icon: ShieldAlert, to: "/admin/analises-criticas" },
  { label: "Serviços", icon: Wrench, to: "/admin/servicos" },
  { label: "Equipamentos", icon: Monitor, to: "/admin/equipamentos" },
  { label: "Modelo da proposta", icon: FileText, to: "/admin/modelo-proposta" },
  { label: "Usuários", icon: Users, to: "/admin/usuarios" },
  { label: "Histórico", icon: History, to: "/admin/historico" },
];

const AdminLayout = ({ children, title }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const { session, signOut } = useAuth();
  const userName = session?.user.name ?? "Usuário";
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const handleSignOut = () => {
    signOut();
    navigate("/", { replace: true });
  };

  const role = session?.user.role;
  const dashboardSubtitle =
    role === ROLES.Admin ? "Administração" : role === ROLES.Comercial ? "Comercial" : "Engenharia";

  const visibleNavItems = navItems.filter((item) => {
    if (item.to === "/admin/fabricantes" || item.to === "/admin/organismos") return !isEngenheiro(session?.user.role);
    if (item.to === "/admin/historico" || item.to === "/admin/usuarios" || item.to === "/admin/modelo-proposta") return isAdmin(session?.user.role);
    return true;
  });

  const filteredNavItems = visibleNavItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - white */}
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-card">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground">
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none">
              <path d="M14 0L28 14L14 28L0 14L14 0Z" className="fill-background" />
            </svg>
          </div>
          <div>
            <p className="font-heading text-sm font-bold tracking-tight">EASY System</p>
            <p className="text-[10px] text-muted-foreground">Painel Administrativo</p>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 space-y-0.5 px-3 pt-2">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeClassName="bg-foreground text-background hover:bg-foreground hover:text-background font-medium"
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.to === "/admin" ? (
                <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                  {item.label}
                  <span className="truncate text-[10px] font-normal opacity-85">{dashboardSubtitle}</span>
                </span>
              ) : (
                item.label
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <button
          type="button"
          onClick={handleSignOut}
          className="flex items-center gap-2.5 border-t border-border px-4 py-4 text-left transition-colors hover:bg-accent"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-xs font-semibold">
            {userInitials || "US"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium">{userName}</p>
            <p className="truncate text-[11px] text-muted-foreground">Sair do sistema</p>
          </div>
          <LogOut className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </aside>

      {/* Main content */}
      {/* min-w-0: sem isso a coluna cresce com tabelas largas em vez de rolá-las */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-6">
          <h2 className="font-heading text-sm font-semibold">{title}</h2>
          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <div
                className={`flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-sm transition-colors ${
                  isSearchFocused ? "border-foreground" : "border-border"
                }`}
              >
                <Search className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar páginas..."
                  className="w-40 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                />
              </div>

              {isSearchFocused && searchQuery && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-border bg-card p-1 shadow-lg">
                  {filteredNavItems.length > 0 ? (
                    filteredNavItems.map((item) => (
                      <button
                        key={item.to}
                        onClick={() => {
                          navigate(item.to);
                          setSearchQuery("");
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-left hover:bg-accent hover:text-foreground"
                      >
                        <item.icon className="h-4 w-4 text-muted-foreground" />
                        {item.label}
                      </button>
                    ))
                  ) : (
                    <div className="p-3 text-center text-xs text-muted-foreground">
                      Nenhuma página encontrada.
                    </div>
                  )}
                </div>
              )}
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <button className="text-muted-foreground transition-colors hover:text-foreground">
                  <HelpCircle className="h-4.5 w-4.5" />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Instruções do Sistema</DialogTitle>
                  <DialogDescription>
                    Informações importantes sobre o uso da plataforma EASY.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4 text-sm text-muted-foreground">
                  <p className="mb-2">
                    <strong className="text-foreground">Perfis de Acesso:</strong>
                    <br />- <strong>Admin / Comercial:</strong> Podem criar e aprovar propostas, além de acesso total.
                    <br />- <strong>Engenheiro:</strong> Apenas visualiza propostas e cadastros.
                  </p>
                  <p>
                    Para mais detalhes técnicos, contate o administrador do sistema. 
                    Nenhuma rota do backend ou infraestrutura foi alterada nesta versão.
                  </p>
                </div>
              </DialogContent>
            </Dialog>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-8 w-8 overflow-hidden rounded-full bg-muted outline-none ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label="Abrir menu do usuário"
                >
                  <span className="flex h-full w-full items-center justify-center bg-foreground/10 text-xs font-semibold">
                    {userInitials || "US"}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate text-sm">{userName}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {session?.user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="cursor-pointer text-red-600 focus:text-red-600"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
