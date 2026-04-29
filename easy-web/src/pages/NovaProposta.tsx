import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { ArrowRight, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  ClientDto,
  EquipmentDto,
  formatCurrency,
  getClients,
  getEquipments,
  getManufacturers,
  getServiceTypeLabel,
  getServices,
  ManufacturerDto,
  ServiceDto,
  createProposal,
} from "@/lib/catalog";

const NovaProposta = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getClients(),
      getServices(),
      getEquipments({ includeInactive: false }),
      getManufacturers(),
    ])
      .then(([clientItems, serviceItems, equipmentItems, manufacturerItems]) => {
        if (!isMounted) {
          return;
        }

        setClients(clientItems);
        setServices(serviceItems);
        setEquipments(equipmentItems);
        setManufacturers(manufacturerItems);
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Nao foi possivel carregar os dados.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const equipmentById = useMemo(
    () => new Map(equipments.map((equipment) => [equipment.id, equipment])),
    [equipments],
  );

  const manufacturerById = useMemo(
    () => new Map(manufacturers.map((manufacturer) => [manufacturer.id, manufacturer])),
    [manufacturers],
  );

  const selected = useMemo(
    () => services.filter((service) => selectedServices.includes(service.id)),
    [selectedServices, services],
  );

  const total = selected.reduce((sum, service) => sum + service.price, 0);
  const canSubmit = selectedClientId && selectedServices.length > 0 && !isSubmitting;

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((serviceId) => serviceId !== id) : [...prev, id],
    );
  };

  const getServiceTitle = (service: ServiceDto) => {
    const equipment = equipmentById.get(service.equipmentId);
    const manufacturer = equipment
      ? manufacturerById.get(equipment.manufacturerId)?.name
      : undefined;

    return [equipment?.name, equipment?.model, manufacturer].filter(Boolean).join(" - ");
  };

  const handleSubmit = async () => {
    setErrorMessage("");

    if (!selectedClientId || selectedServices.length === 0) {
      setErrorMessage("Selecione um cliente e ao menos um servico.");
      return;
    }

    setIsSubmitting(true);

    try {
      const proposal = await createProposal({
        clientId: selectedClientId,
        userId: session?.user.id || undefined,
        serviceIds: selectedServices,
      });

      navigate(`/propostas/${proposal.id}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel criar a proposta.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight">Nova Proposta</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure cliente e servicos usando os dados cadastrados no backend.
          </p>
        </div>

        {errorMessage && (
          <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col gap-8 lg:flex-row">
          <div className="flex-1 space-y-8">
            <section>
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                  1
                </span>
                <h2 className="font-heading text-lg font-semibold">Selecionar Cliente</h2>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
                  Cliente
                </label>
                <select
                  value={selectedClientId}
                  onChange={(event) => setSelectedClientId(event.target.value)}
                  disabled={isLoading || clients.length === 0}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">
                    {isLoading ? "Carregando clientes..." : "Selecione um cliente"}
                  </option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} - {client.cnpj}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                    2
                  </span>
                  <h2 className="font-heading text-lg font-semibold">Catalogo de Servicos</h2>
                </div>
                <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                  {services.length} servicos
                </span>
              </div>

              {isLoading && (
                <p className="rounded-lg border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                  Carregando catalogo...
                </p>
              )}

              {!isLoading && services.length === 0 && (
                <p className="rounded-lg border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                  Nenhum servico cadastrado.
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {services.map((service) => {
                  const isSelected = selectedServices.includes(service.id);
                  const serviceTitle = getServiceTitle(service);

                  return (
                    <button
                      key={service.id}
                      type="button"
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
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-sm font-semibold">{service.description}</span>
                          <span className="shrink-0 text-sm font-semibold">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {serviceTitle || "Equipamento nao encontrado"} -{" "}
                          {getServiceTypeLabel(service.type)} - {service.deadlineDays} dias
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="w-full lg:w-80">
            <div className="sticky top-24 rounded-xl border border-border bg-card p-6 shadow-sm">
              <h3 className="font-heading text-lg font-semibold">Resumo da Proposta</h3>

              <div className="mt-4 space-y-3">
                {selected.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum servico selecionado.</p>
                )}

                {selected.map((service) => (
                  <div key={service.id} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <p className="font-medium">{service.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {getServiceTypeLabel(service.type)}
                      </p>
                    </div>
                    <span className="font-semibold">{formatCurrency(service.price)}</span>
                  </div>
                ))}
              </div>

              <div className="my-4 border-t border-border" />

              <div className="flex items-center justify-between">
                <span className="font-heading font-semibold">Total Geral</span>
                <span className="font-heading text-xl font-bold">{formatCurrency(total)}</span>
              </div>

              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-foreground py-3 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSubmitting ? "Criando..." : "Criar Proposta"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default NovaProposta;
