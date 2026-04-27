import { Search, Bell, LogOut } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const AppHeader = () => {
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
    <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background px-6">
      <div className="flex items-center gap-8">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <path d="M14 0L28 14L14 28L0 14L14 0Z" className="fill-foreground" />
          </svg>
          <span className="font-heading text-lg font-semibold tracking-tight">EASY</span>
        </div>

        {/* Nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {["Dashboard", "Clientes", "Propostas", "Catálogo"].map((item) => (
            <NavLink
              key={item}
              to={item === "Propostas" ? "/propostas" : "#"}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeClassName="text-foreground font-semibold border-b-2 border-foreground pb-0.5"
            >
              {item}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-accent/50 px-3 py-1.5 text-sm text-muted-foreground md:flex">
          <Search className="h-4 w-4" />
          <span>Buscar...</span>
        </div>
        <button className="relative text-muted-foreground transition-colors hover:text-foreground">
          <Bell className="h-5 w-5" />
        </button>
        <button
          onClick={handleSignOut}
          className="text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Sair do sistema"
        >
          <LogOut className="h-5 w-5" />
        </button>
        <div className="h-8 w-8 overflow-hidden rounded-full bg-muted">
          <div className="flex h-full w-full items-center justify-center bg-foreground/10 text-xs font-semibold text-foreground">
            {userInitials || "US"}
          </div>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
