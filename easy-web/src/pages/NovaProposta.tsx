import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import { Check, Plus } from "lucide-react";

interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
}

const SERVICES: Service[] = [
  { id: "1", name: "Consultoria Estratégica", description: "Análise de mercado e definição de KPI's.", price: 2500 },
  { id: "2", name: "Desenvolvimento Web", description: "Criação de landing pages e sistemas.", price: 5800 },
  { id: "3", name: "Gestão de Tráfego", description: "Configuração de Meta Ads e Google Ads.", price: 1200 },
  { id: "4", name: "Suporte Mensal", description: "Manutenção e backups semanais.", price: 450 },
];

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const NovaProposta = () => {
  const [selectedServices, setSelectedServices] = useState<string[]>(["1", "3"]);

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const selected = SERVICES.filter((s) => selectedServices.includes(s.id));
  const subtotal = selected.reduce((sum, s) => sum + s.price, 0);
  const discount = 0;
  const total = subtotal - discount;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight">Nova Proposta</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure os detalhes do serviço e o cliente destinatário.
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Left Column */}
          <div className="flex-1 space-y-8">
            {/* Step 1: Client */}
            <section>
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                  1
                </span>
                <h2 className="font-heading text-lg font-semibold">Selecionar Cliente</h2>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Nome do Cliente
                </label>
                <select className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground">
                  <option>Selecione um cliente da base de dados</option>
                  <option>Tech Solutions LTDA</option>
                  <option>Studio Criativo ME</option>
                </select>
              </div>
            </section>

            {/* Step 2: Services */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                    2
                  </span>
                  <h2 className="font-heading text-lg font-semibold">Catálogo de Serviços</h2>
                </div>
                <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                  {SERVICES.length} Serviços Disponíveis
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SERVICES.map((service) => {
                  const isSelected = selectedServices.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      onClick={() => toggleService(service.id)}
                      className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-foreground bg-accent/50"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isSelected
                            ? "border-foreground bg-foreground"
                            : "border-muted-foreground/40"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 text-background" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">{service.name}</span>
                          <span className="text-sm font-semibold">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {service.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button className="mt-4 flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                <Plus className="h-4 w-4" />
                Ver Catálogo Completo
              </button>
            </section>
          </div>

          {/* Right Column: Summary */}
          <aside className="w-full lg:w-80">
            <div className="sticky top-24 rounded-xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-heading text-lg font-semibold">Resumo do Pedido</h3>

              <div className="mt-4 space-y-3">
                {selected.map((s) => (
                  <div key={s.id} className="flex items-start justify-between text-sm">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">1 Unidade</p>
                    </div>
                    <span className="font-semibold">{formatCurrency(s.price)}</span>
                  </div>
                ))}
              </div>

              <div className="my-4 border-t border-border" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Desconto (0%)</span>
                  <span className="text-green-600 dark:text-green-400">- {formatCurrency(discount)}</span>
                </div>
              </div>

              <div className="my-4 border-t border-border" />

              <div className="flex items-center justify-between">
                <span className="font-heading font-semibold">Total Geral</span>
                <span className="font-heading text-xl font-bold">{formatCurrency(total)}</span>
              </div>

              <button className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Gerar Proposta PDF
              </button>

              <button className="mt-3 w-full text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                Salvar Rascunho
              </button>

              <div className="mt-4 flex items-start gap-2 rounded-lg bg-accent/60 p-3">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mt-0.5 shrink-0">
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" className="text-muted-foreground" />
                  <path d="M8 7V11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="text-muted-foreground" />
                  <circle cx="8" cy="5" r="0.7" className="fill-muted-foreground" />
                </svg>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Esta proposta terá validade de 15 dias após a emissão. Você poderá editá-la até que o cliente aceite os termos.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © 2024 EASY · Gestão Inteligente de Serviços. Desenvolvido para máxima produtividade.
      </footer>
    </div>
  );
};

export default NovaProposta;
