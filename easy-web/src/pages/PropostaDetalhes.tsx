import AppHeader from "@/components/AppHeader";
import { Download, Info, Mail, User, Building } from "lucide-react";

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const services = [
  { name: "Desenvolvimento Frontend", desc: "Desenvolvimento de dashboard administrativo", qty: "80 horas", unit: 120, total: 9600 },
  { name: "Consultoria UI/UX", desc: "Prototipação de baixa e alta fidelidade", qty: "20 horas", unit: 110, total: 2200 },
  { name: "Configuração de Servidor", desc: "Instalação e setup inicial de ambiente", qty: "1 unid.", unit: 650, total: 650 },
];

const subtotal = 11800;
const tax = 650;
const total = 12450;

const PropostaDetalhes = () => {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Breadcrumb */}
        <nav className="mb-4 text-xs text-muted-foreground">
          Home / Propostas / <span className="text-foreground">Detalhes da Proposta</span>
        </nav>

        {/* Title row */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight">Proposta #2023-085</h1>
            <p className="mt-1 text-sm text-muted-foreground">Emitida em 25 de Outubro, 2023</p>
          </div>
          <button className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <Download className="h-4 w-4" />
            Baixar PDF
          </button>
        </div>

        {/* Status banner */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground">
              <Info className="h-4 w-4 text-background" />
            </div>
            <div>
              <p className="text-sm font-semibold">Status: Emitida</p>
              <p className="text-xs text-muted-foreground">
                Esta proposta está aguardando a análise final do cliente para ser oficializada.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button className="rounded-lg border border-destructive px-5 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10">
              Reprovar
            </button>
            <button className="rounded-lg bg-foreground px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90">
              Aprovar
            </button>
          </div>
        </div>

        {/* Content grid */}
        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Client Info */}
          <div className="w-full space-y-5 lg:w-72">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="mb-5 font-heading text-base font-semibold">Informações do Cliente</h2>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Building className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Razão Social</p>
                    <p className="text-sm font-semibold">Tech Solutions LTDA</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Contato Responsável</p>
                    <p className="text-sm font-semibold">Roberto Albuquerque</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-semibold">contato@techsolutions.com</p>
                  </div>
                </div>
              </div>

              <div className="my-4 border-t border-border" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Validade da Proposta</span>
                  <span className="font-medium">15 dias (10/11/2023)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Condição de Pagamento</span>
                  <span className="font-medium">30/60 dias</span>
                </div>
              </div>
            </div>

            {/* Total Card */}
            <div className="rounded-xl bg-foreground p-6 text-background">
              <p className="text-xs font-medium opacity-80">Total da Proposta</p>
              <p className="text-xs opacity-60">Valor com impostos inclusos</p>
              <p className="mt-2 font-heading text-3xl font-bold">{formatCurrency(total)}</p>

              <div className="mt-4 rounded-lg bg-background/10 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="opacity-80">Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="opacity-80">Impostos (ISS/PIS):</span>
                  <span>{formatCurrency(tax)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Services Table */}
          <div className="flex-1">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="mb-5 font-heading text-base font-semibold">
                Lista de Serviços Contratados
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="pb-3 pr-4">Serviço/Produto</th>
                      <th className="pb-3 pr-4">Quantidade</th>
                      <th className="pb-3 pr-4">Vlr. Unitário</th>
                      <th className="pb-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((s, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="py-4 pr-4">
                          <p className="font-semibold">{s.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{s.desc}</p>
                        </td>
                        <td className="py-4 pr-4 text-muted-foreground">{s.qty}</td>
                        <td className="py-4 pr-4 text-muted-foreground">{formatCurrency(s.unit)}</td>
                        <td className="py-4 text-right font-semibold">{formatCurrency(s.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Observations */}
              <div className="mt-6">
                <h3 className="mb-2 text-sm font-semibold">Observações:</h3>
                <p className="text-xs italic leading-relaxed text-muted-foreground">
                  "Este valor inclui todas as revisões solicitadas durante a fase de design. O prazo
                  estimado para entrega final é de 45 dias úteis após o aceite formal desta proposta."
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <span>© 2023 EASY · Sistema de Gestão de Propostas.</span>
          <a href="#" className="hover:text-foreground">Termos de Uso</a>
          <a href="#" className="hover:text-foreground">Privacidade</a>
          <a href="#" className="hover:text-foreground">Suporte</a>
        </div>
      </footer>
    </div>
  );
};

export default PropostaDetalhes;
