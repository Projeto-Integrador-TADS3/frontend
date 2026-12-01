import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext.tsx";
import ProtectedRoute from "@/components/ProtectedRoute.tsx";
import RequireRole from "@/components/RequireRole.tsx";
import { ROLES } from "@/lib/roles";
import Index from "./pages/Index.tsx";
import NovaProposta from "./pages/NovaProposta.tsx";
import PropostaDetalhes from "./pages/PropostaDetalhes.tsx";
import Dashboard from "./pages/admin/Dashboard.tsx";
import Usuarios from "./pages/admin/Usuarios.tsx";
import Equipamentos from "./pages/admin/Equipamentos.tsx";
import CadastrarEquipamento from "./pages/admin/CadastrarEquipamento.tsx";
import PropostaAdmin from "./pages/admin/PropostaAdmin.tsx";
import NotFound from "./pages/NotFound.tsx";
import CreateAccount from "./pages/CriarConta.tsx";
import Clientes from "./pages/admin/Clientes.tsx";
import Relatorios from "./pages/admin/Relatorios";
import ClienteDetalhes from "./pages/admin/ClienteDetalhes.tsx";
import Fabricantes from "./pages/admin/Fabricantes.tsx";
import OrganismosLaboratorios from "./pages/admin/OrganismosLaboratorios.tsx";
import Servicos from "./pages/admin/Servicos.tsx";
import AnalisesCriticas from "./pages/admin/AnalisesCriticas.tsx";
import Historico from "./pages/admin/Historico.tsx";
import PropostaPublica from "./pages/PropostaPublica.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            {/* Página do cliente: pública, acessada pelo link assinado da proposta. */}
            <Route path="/p/:token" element={<PropostaPublica />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/propostas" element={<NovaProposta />} />
              <Route path="/propostas/:id" element={<PropostaDetalhes />} />
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/propostas" element={<PropostaAdmin />} />
              <Route path="/admin/propostas/:id" element={<PropostaAdmin />} />
              <Route path="/admin/clientes" element={<Clientes />} />
              <Route path="/admin/clientes/:id" element={<ClienteDetalhes />} />
              <Route path="/admin/relatorios" element={<Relatorios />} />
              <Route element={<RequireRole roles={[ROLES.Admin, ROLES.Comercial]} />}>
                <Route path="/admin/fabricantes" element={<Fabricantes />} />
                <Route path="/admin/organismos" element={<OrganismosLaboratorios />} />
              </Route>
              <Route path="/admin/servicos" element={<Servicos />} />
              <Route path="/admin/analises-criticas" element={<AnalisesCriticas />} />
              <Route element={<RequireRole roles={[ROLES.Admin]} />}>
                <Route path="/admin/historico" element={<Historico />} />
                <Route path="/admin/usuarios" element={<Usuarios />} />
                <Route path="/admin/usuarios/novo" element={<CreateAccount />} />
              </Route>
              <Route path="/admin/equipamentos" element={<Equipamentos />} />
              <Route path="/admin/equipamentos/novo" element={<CadastrarEquipamento />} />
              <Route path="/admin/equipamentos/:id" element={<CadastrarEquipamento />} />
            </Route>
            <Route path="/criar-conta" element={<Navigate to="/" replace />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
