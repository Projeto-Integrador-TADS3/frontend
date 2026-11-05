import { useSearchParams } from "react-router-dom";
import { BriefcaseBusiness, HardHat } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import CommercialDashboard from "@/components/dashboard/CommercialDashboard";
import EngineeringDashboard from "@/components/dashboard/EngineeringDashboard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { ROLES } from "@/lib/roles";

type DashboardView = "commercial" | "engineering";

/**
 * Painel por perfil:
 * - Admin: abas Comercial | Engenharia (aba em `?view=`);
 * - Comercial: painel comercial (o de engenharia responde 403 e nunca é chamado);
 * - Engenheiro (e qualquer outro perfil): painel de engenharia, sem nenhum valor.
 */
const Dashboard = () => {
  const { session } = useAuth();
  const role = session?.user.role;
  const [searchParams, setSearchParams] = useSearchParams();

  if (role === ROLES.Admin) {
    const view: DashboardView = searchParams.get("view") === "engineering" ? "engineering" : "commercial";

    const handleViewChange = (value: string) =>
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        if (value === "engineering") next.set("view", "engineering");
        else next.delete("view");
        return next;
      });

    const tabs = (
      <Tabs value={view} onValueChange={handleViewChange}>
        <TabsList className="h-10 rounded-lg border border-border bg-card p-1">
          <TabsTrigger value="commercial" className="gap-2 rounded-md data-[state=active]:bg-foreground data-[state=active]:text-background">
            <BriefcaseBusiness className="h-4 w-4" />
            Comercial
          </TabsTrigger>
          <TabsTrigger value="engineering" className="gap-2 rounded-md data-[state=active]:bg-foreground data-[state=active]:text-background">
            <HardHat className="h-4 w-4" />
            Engenharia
          </TabsTrigger>
        </TabsList>
      </Tabs>
    );

    return (
      <AdminLayout title="Painel">
        {/* Only the active tab is mounted, so only its endpoint is called. */}
        {view === "engineering" ? (
          <EngineeringDashboard headerExtra={tabs} />
        ) : (
          <CommercialDashboard headerExtra={tabs} />
        )}
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Painel">
      {role === ROLES.Comercial ? <CommercialDashboard /> : <EngineeringDashboard />}
    </AdminLayout>
  );
};

export default Dashboard;
