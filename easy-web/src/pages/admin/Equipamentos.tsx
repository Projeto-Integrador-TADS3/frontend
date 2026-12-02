import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { BadgeCheck, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Power, Search, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  deleteEquipment,
  EquipmentDto,
  getEquipments,
  getEquipmentTypeLabel,
  getManufacturers,
  ManufacturerDto,
  toggleEquipment,
  VERSIONED_ENTITIES,
} from "@/lib/catalog";
import { useAuth } from "@/contexts/AuthContext";
import { canManageCatalog } from "@/lib/roles";

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const Equipamentos = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  /** Engenheiro e Admin mantêm equipamentos; o Comercial só visualiza. */
  const canWrite = canManageCatalog(session?.user.role);
  const [equipments, setEquipments] = useState<EquipmentDto[]>([]);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    Promise.all([getEquipments({ includeInactive: true }), getManufacturers()])
      .then(([equipmentItems, manufacturerItems]) => {
        if (isMounted) {
          setEquipments(equipmentItems);
          setManufacturers(manufacturerItems);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar equipamentos.",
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

  const manufacturerById = useMemo(
    () => new Map(manufacturers.map((manufacturer) => [manufacturer.id, manufacturer])),
    [manufacturers],
  );

  const filteredEquipments = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return equipments;
    }

    return equipments.filter((equipment) =>
      [
        equipment.name,
        manufacturerById.get(equipment.manufacturerId)?.name,
        equipment.model,
        getEquipmentTypeLabel(equipment.type),
        equipment.isAccredited ? "acreditado" : "",
        ...equipment.technologies.map((technology) => technology.name),
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [equipments, manufacturerById, search]);

  const handleToggle = async (equipment: EquipmentDto) => {
    setUpdatingId(equipment.id);
    setMessage("");
    setErrorMessage("");

    try {
      const updated = await toggleEquipment(equipment.id);
      setEquipments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setMessage(`Equipamento ${updated.isActive ? "ativado" : "desativado"} com sucesso.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível atualizar o equipamento.",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const handleDelete = async (equipment: EquipmentDto) => {
    const confirmed = window.confirm(`Excluir o equipamento ${equipment.name}?`);

    if (!confirmed) {
      return;
    }

    setDeletingId(equipment.id);
    setMessage("");
    setErrorMessage("");

    try {
      await deleteEquipment(equipment.id);
      setEquipments((current) => current.filter((item) => item.id !== equipment.id));
      setMessage("Equipamento excluído com sucesso.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir o equipamento.",
      );
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AdminLayout title="Equipamentos">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Equipamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {canWrite
              ? "Consulte e mantenha os equipamentos. Eles também podem ser cadastrados direto na criação do serviço."
              : "Consulte os equipamentos cadastrados. Somente Engenheiro e Admin alteram este cadastro."}
          </p>
        </div>
        {canWrite && (
          <button
            onClick={() => navigate("/admin/equipamentos/novo")}
            className="flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo Equipamento
          </button>
        )}
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar equipamento..."
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {message && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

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
                <th className="px-6 py-4">Nome</th>
                <th className="px-6 py-4">Fabricante</th>
                <th className="px-6 py-4">Modelo</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Tecnologias</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={7}>
                    Carregando equipamentos...
                  </td>
                </tr>
              )}

              {!isLoading && filteredEquipments.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={7}>
                    Nenhum equipamento encontrado.
                  </td>
                </tr>
              )}

              {!isLoading &&
                filteredEquipments.map((equipment) => (
                  <tr
                    key={equipment.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="px-6 py-4 font-medium">
                      {equipment.name}
                      {equipment.version ? (
                        <span className="ml-2 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          v{equipment.version}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {manufacturerById.get(equipment.manufacturerId)?.name ??
                        equipment.manufacturerId}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{equipment.model}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted-foreground">{getEquipmentTypeLabel(equipment.type)}</span>
                        {equipment.isAccredited && (
                          <span
                            title="Acreditado: a proposta recebe o selo Anatel"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                          >
                            <BadgeCheck className="h-3 w-3" />
                            Acreditado
                          </span>
                        )}
                        {equipment.sourceEquipmentId && (
                          <span
                            title={`Criado a partir de outro equipamento ao cadastrar um serviço${
                              equipments.find((item) => item.id === equipment.sourceEquipmentId)?.name
                                ? ` (origem: ${equipments.find((item) => item.id === equipment.sourceEquipmentId)?.name})`
                                : ""
                            }`}
                            className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                          >
                            Instância
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex max-w-64 flex-wrap gap-1">
                        {equipment.technologies.length === 0 && (
                          <span className="text-muted-foreground">-</span>
                        )}
                        {equipment.technologies.map((technology) => (
                          <span
                            key={technology.id}
                            title={stripHtml(technology.scope ?? "")}
                            className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium"
                          >
                            {technology.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          equipment.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {equipment.isActive ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <VersionHistoryDialog
                          entityName={VERSIONED_ENTITIES.Equipment}
                          entityId={equipment.id}
                          title={equipment.name}
                          iconOnly
                        />
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/equipamentos/${equipment.id}`)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          aria-label={canWrite ? "Editar equipamento" : "Ver equipamento"}
                        >
                          {canWrite ? <Pencil className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        {canWrite && (
                        <>
                        <button
                          type="button"
                          disabled={updatingId === equipment.id}
                          onClick={() => handleToggle(equipment)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Alternar status do equipamento"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === equipment.id}
                          onClick={() => handleDelete(equipment)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Excluir equipamento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            Mostrando {filteredEquipments.length} de {equipments.length} equipamentos
          </p>
          <div className="flex items-center gap-1">
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-sm font-medium text-background">
              1
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Equipamentos;
