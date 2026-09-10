import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowLeft, Building, Calendar, CheckCircle, Info, Mail, Search, Trash2, User, XCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  approveProposal,
  ClientDto,
  CriticalAnalysisDto,
  deleteProposal,
  EquipmentDto,
  formatCurrency,
  getClient,
  getClients,
  getCriticalAnalyses,
  getEquipments,
  getManufacturers,
  getProposal,
  getProposals,
  getProposalStageLabel,
  getProposalStatusClass,
  getProposalStatusLabel,
  getServices,
  getServiceTypeLabel,
  getUserById,
  ManufacturerDto,
  PROPOSAL_STAGE_LABELS,
  ProposalDto,
  rejectProposal,
  ServiceDto,
  updateProposalStage,
  UserDto,
} from "@/lib/catalog";
import { isEngenheiro } from "@/lib/roles";

const shortId = (id: string) => id.slice(0, 8).toUpperCase();

const formatDate = (value?: string | null) => {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString("pt-BR");
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

type ProposalItemsPayload = ProposalDto["items"] | { $values?: ProposalDto["items"] };

const getProposalItems = (proposal: ProposalDto | null) => {
  const items = proposal?.items as ProposalItemsPayload | undefined;
  return Array.isArray(items) ? items : items?.$values ?? [];
};

const PropostaAdmin = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const role = session?.user.role;
  const [proposals, setProposals] = useState<ProposalDto[]>([]);
  const [proposal, setProposal] = useState<ProposalDto | null>(null);
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [client, setClient] = useState<ClientDto | null>(null);
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [criticalAnalyses, setCriticalAnalyses] = useState<CriticalAnalysisDto[]>([]);
  const [usersById, setUsersById] = useState<Record<string, UserDto>>({});
  const [user, setUser] = useState<UserDto | null>(null);
  const [dialogEquipment, setDialogEquipment] = useState<EquipmentDto | null>(null);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [deletingProposalId, setDeletingProposalId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const displayPrice = (value: number) => (isEngenheiro(role) ? "—" : formatCurrency(value));

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage("");

    if (id) {
      getProposal(id)
        .then(async (proposalData) => {
          const [clientData, serviceItems, equipmentItems, manufacturerItems, criticalAnalysisItems, userData] =
            await Promise.all([
              getClient(proposalData.clientId),
              getServices(),
              getEquipments({ includeInactive: true }),
              getManufacturers(),
              getCriticalAnalyses(),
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
          setCriticalAnalyses(criticalAnalysisItems);
          setUser(userData);
        })
        .catch((error) => {
          if (isMounted) {
            setErrorMessage(
              error instanceof Error ? error.message : "Não foi possível carregar a proposta.",
            );
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsLoading(false);
          }
        });
    } else {
      Promise.all([getProposals(), getClients()])
        .then(async ([proposalItems, clientItems]) => {
          const userIds = [...new Set(proposalItems.map((item) => item.userId))].filter(Boolean);
          const users = await Promise.all(
            userIds.map((userId) => getUserById(userId).catch(() => null)),
          );

          if (!isMounted) {
            return;
          }

          setProposals(proposalItems);
          setClients(clientItems);
          setUsersById(
            users.reduce<Record<string, UserDto>>((acc, item) => {
              if (item) {
                acc[item.id] = item;
              }
              return acc;
            }, {}),
          );
        })
        .catch((error) => {
          if (isMounted) {
            setErrorMessage(
              error instanceof Error ? error.message : "Não foi possível carregar propostas.",
            );
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsLoading(false);
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  const clientById = useMemo(
    () => new Map(clients.map((item) => [item.id, item])),
    [clients],
  );

  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services],
  );

  const equipmentById = useMemo(
    () => new Map(equipments.map((equipment) => [equipment.id, equipment])),
    [equipments],
  );

  const criticalAnalysisById = useMemo(
    () => new Map(criticalAnalyses.map((analysis) => [analysis.id, analysis])),
    [criticalAnalyses],
  );

  const manufacturerById = useMemo(
    () => new Map(manufacturers.map((manufacturer) => [manufacturer.id, manufacturer])),
    [manufacturers],
  );

  const filteredProposals = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return proposals;
    }

    return proposals.filter((item) => {
      const currentClient = clientById.get(item.clientId);
      const currentUser = usersById[item.userId];

      return [
        item.id,
        currentClient?.name,
        currentClient?.cnpj,
        currentUser?.name,
        getProposalStatusLabel(item.status),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [clientById, proposals, search, usersById]);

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
        error instanceof Error ? error.message : "Não foi possível atualizar a proposta.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleStageChange = async (nextStage: string) => {
    if (!proposal) {
      return;
    }

    setIsUpdatingStage(true);
    setErrorMessage("");

    try {
      const updated = await updateProposalStage(proposal.id, Number(nextStage));
      setProposal(updated);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível atualizar o acompanhamento.",
      );
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const handleDeleteProposal = async (target: ProposalDto, redirectAfterDelete = false) => {
    const confirmed = window.confirm(`Excluir a proposta #${shortId(target.id)}?`);

    if (!confirmed) {
      return;
    }

    setDeletingProposalId(target.id);
    setErrorMessage("");

    try {
      await deleteProposal(target.id);
      setProposals((current) => current.filter((item) => item.id !== target.id));

      if (redirectAfterDelete) {
        navigate("/admin/propostas");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir a proposta.",
      );
    } finally {
      setDeletingProposalId("");
    }
  };

  if (id) {
    const items = getProposalItems(proposal);

    return (
      <AdminLayout title="Detalhes da Proposta">
        <button
          type="button"
          onClick={() => navigate("/admin/propostas")}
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
                <h1 className="font-heading text-2xl font-bold tracking-tight">
                  Proposta {proposal.code || `#${shortId(proposal.id)}`}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Emitida em {formatDate(proposal.createdAt)} - Responsável:{" "}
                  {user?.name ?? proposal.userId}
                </p>
              </div>
              <button
                type="button"
                disabled={deletingProposalId === proposal.id}
                onClick={() => handleDeleteProposal(proposal, true)}
                className="inline-flex items-center gap-2 rounded-lg border border-destructive px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                {deletingProposalId === proposal.id ? "Excluindo..." : "Excluir"}
              </button>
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
                    Total: {displayPrice(proposal.totalPrice)}
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange("reject")}
                  className="inline-flex items-center gap-2 rounded-lg border border-destructive px-5 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reprovar
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange("approve")}
                  className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle className="h-4 w-4" />
                  Aprovar
                </button>
              </div>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
              <div>
                <p className="text-sm font-semibold">Acompanhamento</p>
                <p className="text-xs text-muted-foreground">
                  Etapa atual: {getProposalStageLabel(proposal.stage)}
                </p>
              </div>
              <select
                value={Number(proposal.stage)}
                disabled={isUpdatingStage}
                onChange={(event) => handleStageChange(event.target.value)}
                className="rounded-lg border border-border bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60"
              >
                {Object.entries(PROPOSAL_STAGE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-8 lg:flex-row">
              <div className="w-full space-y-5 lg:w-72">
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="mb-5 font-heading text-base font-semibold">
                    Informações do Cliente
                  </h2>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Building className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Razão Social</p>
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
                      <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Emissão</p>
                        <p className="text-sm font-semibold">{formatDate(proposal.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-foreground p-6 text-background">
                  <p className="text-xs font-medium opacity-80">Total da Proposta</p>
                  <p className="mt-2 font-heading text-3xl font-bold">
                    {displayPrice(proposal.totalPrice)}
                  </p>
                </div>
              </div>

              <div className="flex-1">
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-heading text-base font-semibold">Serviços Contratados</h2>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      Clique em <Info className="h-3.5 w-3.5 text-blue-500" /> para ver todos os detalhes do equipamento
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <th className="pb-3 pr-4">Serviço</th>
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

                          const primaryPhoto =
                            equipment?.photos?.find((p) => p.isPrimary) ??
                            equipment?.photos?.[0];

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
                              <td className="py-4 pr-4">
                                <div className="flex items-start gap-2">
                                  {primaryPhoto && (
                                    <img
                                      src={primaryPhoto.url}
                                      alt={equipment?.name}
                                      className="h-10 w-10 shrink-0 rounded object-cover"
                                    />
                                  )}
                                  <div>
                                    <p className="flex items-center gap-1 text-muted-foreground">
                                      <span>
                                        {[equipment?.name, equipment?.model, manufacturer?.name]
                                          .filter(Boolean)
                                          .join(" - ") || "-"}
                                      </span>
                                      {equipment && (
                                        <button
                                          type="button"
                                          onClick={() => setDialogEquipment(equipment)}
                                          className="shrink-0 text-blue-500 hover:text-blue-600"
                                          aria-label="Ver detalhes do equipamento"
                                        >
                                          <Info className="h-4 w-4" />
                                        </button>
                                      )}
                                    </p>
                                    {equipment?.requirement && (
                                      <p className="mt-0.5 text-xs text-muted-foreground">
                                        {equipment.requirement}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 pr-4 text-muted-foreground">
                                {service ? getServiceTypeLabel(service.type) : "-"}
                              </td>
                              <td className="py-4 text-right font-semibold">
                                {displayPrice(item.priceAtTime)}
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

      <Dialog open={!!dialogEquipment} onOpenChange={(open) => !open && setDialogEquipment(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogEquipment?.name}</DialogTitle>
          </DialogHeader>
          {dialogEquipment && (() => {
            const dlgManufacturer = manufacturerById.get(dialogEquipment.manufacturerId);
            const dlgCriticalAnalysis = criticalAnalysisById.get(dialogEquipment.criticalAnalysisId);
            const dlgPhoto = dialogEquipment.photos?.find(p => p.isPrimary) ?? dialogEquipment.photos?.[0];
            return (
              <div className="space-y-4">
                {dlgPhoto && (
                  <img src={dlgPhoto.url} alt={dialogEquipment.name} className="h-40 w-full rounded-lg object-cover" />
                )}
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {dlgManufacturer && (
                    <>
                      <span className="font-semibold text-muted-foreground">Fabricante</span>
                      <span>{dlgManufacturer.name}</span>
                    </>
                  )}
                  {dialogEquipment.model && (
                    <>
                      <span className="font-semibold text-muted-foreground">Modelo</span>
                      <span>{dialogEquipment.model}</span>
                    </>
                  )}
                  {dialogEquipment.requirement && (
                    <>
                      <span className="font-semibold text-muted-foreground">Requisito</span>
                      <span>{dialogEquipment.requirement}</span>
                    </>
                  )}
                </div>
                {dialogEquipment.scope && (
                  <div>
                    <p className="mb-2 text-sm font-semibold">Escopo</p>
                    <div
                      className="prose prose-sm max-w-none text-sm text-foreground"
                      dangerouslySetInnerHTML={{ __html: dialogEquipment.scope }}
                    />
                  </div>
                )}
                {dlgCriticalAnalysis && (
                  <div>
                    <p className="mb-2 text-sm font-semibold">
                      Análise Crítica <span className="font-normal text-muted-foreground">— {dlgCriticalAnalysis.title}</span>
                    </p>
                    <div
                      className="prose prose-sm max-w-none text-sm text-foreground"
                      dangerouslySetInnerHTML={{ __html: dlgCriticalAnalysis.content }}
                    />
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Propostas">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Propostas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulte propostas emitidas pelo backend.
          </p>
        </div>
        {!isEngenheiro(role) && (
          <button
            type="button"
            onClick={() => navigate("/propostas")}
            className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Nova Proposta
          </button>
        )}
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar proposta..."
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {errorMessage && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Proposta</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Valor</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Etapa</th>
                <th className="px-6 py-4">Emissão</th>
                <th className="px-6 py-4">Responsável</th>
                <th className="px-6 py-4">Itens</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={9}>
                    Carregando propostas...
                  </td>
                </tr>
              )}

              {!isLoading && filteredProposals.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={9}>
                    Nenhuma proposta encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredProposals.map((item) => {
                  const currentClient = clientById.get(item.clientId);
                  const currentUser = usersById[item.userId];
                  const clientName = currentClient?.name ?? `Cliente ${shortId(item.clientId)}`;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/admin/propostas/${item.id}`)}
                      className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                    >
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                        {item.code || `#${shortId(item.id)}`}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                            {getInitials(clientName) || "CL"}
                          </div>
                          <span className="font-medium">{clientName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium">{displayPrice(item.totalPrice)}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getProposalStatusClass(
                            item.status,
                          )}`}
                        >
                          {getProposalStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {getProposalStageLabel(item.stage)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {currentUser?.name ?? shortId(item.userId)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {getProposalItems(item).length}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          disabled={deletingProposalId === item.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            handleDeleteProposal(item);
                          }}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Excluir proposta"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default PropostaAdmin;
