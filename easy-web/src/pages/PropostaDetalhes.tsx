import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import { ArrowLeft, Building, Calendar, Info, Mail, Phone, User } from "lucide-react";
import {
  approveProposal,
  ClientDto,
  EquipmentDto,
  formatCurrency,
  getClient,
  getEquipments,
  getManufacturers,
  getProposal,
  getProposalStatusClass,
  getProposalStatusLabel,
  getServices,
  getServiceTypeLabel,
  getUserById,
  ManufacturerDto,
  ProposalDto,
  rejectProposal,
  ServiceDto,
  UserDto,
} from "@/lib/catalog";

const shortId = (id: string) => id.slice(0, 8).toUpperCase();

const formatDate = (value?: string | null) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString("pt-BR");
};

type ProposalItemsPayload = ProposalDto["items"] | { $values?: ProposalDto["items"] };

const getProposalItems = (proposal: ProposalDto | null) => {
  const items = proposal?.items as ProposalItemsPayload | undefined;

  if (Array.isArray(items)) {
    return items;
  }

  return items?.$values ?? [];
};

const PropostaDetalhes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState<ProposalDto | null>(null);
  const [client, setClient] = useState<ClientDto | null>(null);
  const [user, setUser] = useState<UserDto | null>(null);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    if (!id) {
      setErrorMessage("Proposta nao informada.");
      setIsLoading(false);
      return;
    }

    getProposal(id)
      .then(async (proposalData) => {
        const [clientData, serviceItems, equipmentItems, manufacturerItems, userResult] =
          await Promise.all([
            getClient(proposalData.clientId),
            getServices(),
            getEquipments({ includeInactive: true }),
            getManufacturers(),
            getUserById(proposalData.userId).catch(() => null),
          ]);

        if (!isMounted) {
          return;
        }

        setProposal(proposalData);
        setClient(clientData);
        setServices(serviceItems);
        setEquipments(equipmentItems);
        setManufacturers(manufacturerItems);
        setUser(userResult);
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Nao foi possivel carregar a proposta.",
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
  }, [id]);

  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services],
  );

  const equipmentById = useMemo(
    () => new Map(equipments.map((equipment) => [equipment.id, equipment])),
    [equipments],
  );

  const manufacturerById = useMemo(
    () => new Map(manufacturers.map((manufacturer) => [manufacturer.id, manufacturer])),
    [manufacturers],
  );

  const items = getProposalItems(proposal);

  const handleStatusChange = async (nextStatus: "approve" | "reject") => {
    if (!proposal) {
      return;
    }

    setIsUpdatingStatus(true);
    setErrorMessage("");

    try {
      const updated =
        nextStatus === "approve"
          ? await approveProposal(proposal.id, proposal.clientId)
          : await rejectProposal(proposal.id, proposal.clientId);

      setProposal(updated);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel atualizar a proposta.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <button
          type="button"
          onClick={() => navigate("/propostas")}
          className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para propostas
        </button>

        {errorMessage && (
          <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage}
          </p>
        )}

        {isLoading && (
          <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Carregando proposta...
          </p>
        )}

        {!isLoading && proposal && (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-3xl font-bold tracking-tight">
                  Proposta #{shortId(proposal.id)}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Emitida em {formatDate(proposal.createdAt)} - Responsavel:{" "}
                  {user?.name ?? proposal.userId}
                </p>
              </div>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground">
                  <Info className="h-4 w-4 text-background" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    Status: {getProposalStatusLabel(proposal.status)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Valor atual: {formatCurrency(proposal.totalPrice)}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange("reject")}
                  className="rounded-lg border border-destructive px-5 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reprovar
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange("approve")}
                  className="rounded-lg bg-foreground px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Aprovar
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-8 lg:flex-row">
              <div className="w-full space-y-5 lg:w-72">
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-5 font-heading text-base font-semibold">
                    Informacoes do Cliente
                  </h2>

                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Building className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Razao Social</p>
                        <p className="text-sm font-semibold">{client?.name ?? proposal.clientId}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">CNPJ</p>
                        <p className="text-sm font-semibold">{client?.cnpj ?? "-"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="text-sm font-semibold">{client?.email ?? "-"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Telefone</p>
                        <p className="text-sm font-semibold">{client?.phone ?? "-"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Emissao</p>
                        <p className="text-sm font-semibold">{formatDate(proposal.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-foreground p-6 text-background">
                  <p className="text-xs font-medium opacity-80">Total da Proposta</p>
                  <p className="mt-2 font-heading text-3xl font-bold">
                    {formatCurrency(proposal.totalPrice)}
                  </p>
                  <span
                    className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getProposalStatusClass(
                      proposal.status,
                    )}`}
                  >
                    {getProposalStatusLabel(proposal.status)}
                  </span>
                </div>
              </div>

              <div className="flex-1">
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-5 font-heading text-base font-semibold">
                    Servicos Contratados
                  </h2>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <th className="pb-3 pr-4">Servico</th>
                          <th className="pb-3 pr-4">Equipamento</th>
                          <th className="pb-3 pr-4">Tipo</th>
                          <th className="pb-3 text-right">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item: { serviceId: string; priceAtTime: number }) => {
                          const service = serviceById.get(item.serviceId);
                          const equipment = service
                            ? equipmentById.get(service.equipmentId)
                            : undefined;
                          const manufacturer = equipment
                            ? manufacturerById.get(equipment.manufacturerId)
                            : undefined;

                          return (
                            <tr key={item.serviceId} className="border-b border-border last:border-0">
                              <td className="py-4 pr-4">
                                <p className="font-semibold">
                                  {service?.description ?? item.serviceId}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  Prazo: {service?.deadlineDays ?? "-"} dias
                                </p>
                              </td>
                              <td className="py-4 pr-4 text-muted-foreground">
                                {[equipment?.name, equipment?.model, manufacturer?.name]
                                  .filter(Boolean)
                                  .join(" - ") || "-"}
                              </td>
                              <td className="py-4 pr-4 text-muted-foreground">
                                {service ? getServiceTypeLabel(service.type) : "-"}
                              </td>
                              <td className="py-4 text-right font-semibold">
                                {formatCurrency(item.priceAtTime)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default PropostaDetalhes;
