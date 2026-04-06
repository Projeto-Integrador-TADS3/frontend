import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/propostas" element={<NovaProposta />} />
          <Route path="/propostas/:id" element={<PropostaDetalhes />} />
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/propostas" element={<PropostaAdmin />} />
          <Route path="/admin/usuarios" element={<Usuarios />} />
          <Route path="/admin/clientes" element={<Clientes />} />
          <Route path="/admin/equipamentos" element={<Equipamentos />} />
          <Route path="/admin/equipamentos/novo" element={<CadastrarEquipamento />} />
          <Route path="/criar-conta" element={<CreateAccount />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
