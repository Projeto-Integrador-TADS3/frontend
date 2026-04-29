import { NavLink } from "@/components/NavLink";
import { Search, Bell, HelpCircle, LayoutDashboard, FileText, Users, Monitor, Settings, LogOut, Wrench } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
}

const navItems = [
  { label: "Painel Principal", icon: LayoutDashboard, to: "/admin" },
  { label: "Propostas", icon: FileText, to: "/admin/propostas" },
  { label: "Clientes", icon: Users, to: "/admin/clientes" },
  { label: "Equipamentos", icon: Monitor, to: "/admin/equipamentos" },
  { label: "Manutenção", icon: Wrench, to: "/admin/manutencao" },
  { label: "Usuários", icon: Users, to: "/admin/usuarios" },
];

const bottomItems = [
  { label: "Configurações", icon: Settings, to: "/admin/configuracoes" },
];

const AdminLayout = ({ children, title }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const userName = session?.user.name ?? "Usuario";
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
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeClassName="bg-foreground text-background hover:bg-foreground hover:text-background font-medium"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom nav */}
        <div className="space-y-0.5 border-t border-border px-3 py-3">
          {bottomItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeClassName="bg-foreground text-background hover:bg-foreground hover:text-background font-medium"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </div>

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
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-6">
          <h2 className="font-heading text-sm font-semibold">{title}</h2>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground md:flex">
              <Search className="h-3.5 w-3.5" />
              <span className="text-xs">Buscar no sistema...</span>
            </div>
            <button className="relative text-muted-foreground transition-colors hover:text-foreground">
              <Bell className="h-4.5 w-4.5" />
            </button>
            <button className="text-muted-foreground transition-colors hover:text-foreground">
              <HelpCircle className="h-4.5 w-4.5" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-8 w-8 overflow-hidden rounded-full bg-muted outline-none ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label="Abrir menu do usuario"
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
