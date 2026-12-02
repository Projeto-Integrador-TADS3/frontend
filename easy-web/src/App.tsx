import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext.tsx";
import ProtectedRoute from "@/components/ProtectedRoute.tsx";
import RequireRole from "@/components/RequireRole.tsx";
import { redirectLegacyHashLinks } from "@/lib/legacy-links";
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
import Relatorios from "./pages/admin/Relatorios.tsx";
import ClienteDetalhes from "./pages/admin/ClienteDetalhes.tsx";
import Fabricantes from "./pages/admin/Fabricantes.tsx";
import OrganismosLaboratorios from "./pages/admin/OrganismosLaboratorios.tsx";
import Servicos from "./pages/admin/Servicos.tsx";
import Historico from "./pages/admin/Historico.tsx";
import PropostaPublica from "./pages/PropostaPublica.tsx";
import PropostaDocumento from "./pages/PropostaDocumento.tsx";
import PropostaDocumentoPublico from "./pages/PropostaDocumentoPublico.tsx";
import ModeloProposta from "./pages/admin/ModeloProposta.tsx";

const queryClient = new QueryClient();

/** Sessão (login) para todas as rotas. Fica dentro do roteador para poder navegar. */
const AuthShell = () => (
  <AuthProvider>
    <Outlet />
  </AuthProvider>
);

// Links antigos (/#/rota) viram /rota antes de o roteador ler a URL.
redirectLegacyHashLinks();

// Roteador de dados: permite bloquear a navegação quando há alterações não salvas (useBlocker).
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AuthShell />}>
      <Route path="/" element={<Index />} />
      {/* Página do cliente: pública, acessada pelo link assinado da proposta. */}
      <Route path="/p/:token" element={<PropostaPublica />} />
      <Route path="/p/:token/documento" element={<PropostaDocumentoPublico />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/propostas" element={<NovaProposta />} />
        <Route path="/propostas/:id" element={<PropostaDetalhes />} />
        <Route element={<RequireRole roles={[ROLES.Admin, ROLES.Comercial]} />}>
          <Route path="/propostas/:id/documento" element={<PropostaDocumento />} />
        </Route>
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/propostas" element={<PropostaAdmin />} />
        <Route path="/admin/propostas/:id" element={<PropostaAdmin />} />
        <Route path="/admin/clientes" element={<Clientes />} />
        <Route path="/admin/clientes/:id" element={<ClienteDetalhes />} />
        <Route path="/admin/relatorios" element={<Relatorios />} />
        {/* Cadastros técnicos: todos visualizam; Engenheiro e Admin editam (o Comercial só vê). */}
        <Route path="/admin/fabricantes" element={<Fabricantes />} />
        <Route path="/admin/organismos" element={<OrganismosLaboratorios />} />
        <Route path="/admin/servicos" element={<Servicos />} />
        <Route path="/admin/analises-criticas" element={<Navigate to="/admin/servicos" replace />} />
        <Route element={<RequireRole roles={[ROLES.Admin]} />}>
          <Route path="/admin/historico" element={<Historico />} />
          <Route path="/admin/modelo-proposta" element={<ModeloProposta />} />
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
    </Route>,
  ),
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <RouterProvider router={router} />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
