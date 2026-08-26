import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, History, ImagePlus, Info, Save, Star, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import RichTextEditor from "@/components/RichTextEditor";
import { useAuth } from "@/contexts/AuthContext";
import { isAdmin } from "@/lib/roles";
import {
  createEquipment,
  CriticalAnalysisDto,
  deleteEquipmentPhoto,
  EquipmentDto,
  EquipmentPhotoDto,
  getCriticalAnalyses,
  getEquipment,
  getManufacturers,
  ManufacturerDto,
  promoteEquipmentPhoto,
  updateEquipment,
  uploadEquipmentPhoto,
} from "@/lib/catalog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EquipmentFormSnapshot {
  name: string;
  manufacturerId: string;
  model: string;
  technology: string;
  requirement: string;
  scope: string;
  criticalAnalysisId: string;
  isActive: boolean;
}

const emptySnapshot: EquipmentFormSnapshot = {
  name: "",
  manufacturerId: "",
  model: "",
  technology: "",
  requirement: "",
  scope: "",
  criticalAnalysisId: "",
  isActive: true,
};

const CadastrarEquipamento = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { session } = useAuth();
  const [name, setName] = useState("");
  const [manufacturerId, setManufacturerId] = useState("");
  const [model, setModel] = useState("");
  const [technology, setTechnology] = useState("");
  const [requirement, setRequirement] = useState("");
  const [scope, setScope] = useState("");
  const [criticalAnalysisId, setCriticalAnalysisId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [criticalAnalyses, setCriticalAnalyses] = useState<CriticalAnalysisDto[]>([]);
  const [photos, setPhotos] = useState<EquipmentPhotoDto[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [pendingPhotoUrls, setPendingPhotoUrls] = useState<string[]>([]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [initialSnapshot, setInitialSnapshot] = useState<EquipmentFormSnapshot>(emptySnapshot);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [pendingLeavePath, setPendingLeavePath] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      try {
        const [manufacturerItems, criticalAnalysisItems] = await Promise.all([
          getManufacturers(),
          getCriticalAnalyses(),
        ]);

        if (!isMounted) return;
        setManufacturers(manufacturerItems);
        setCriticalAnalyses(criticalAnalysisItems);

        if (id) {
          const equipment = await getEquipment(id);

          if (!isMounted) return;
          setName(equipment.name);
          setManufacturerId(equipment.manufacturerId);
          setModel(equipment.model);
          setTechnology(equipment.technology ?? "");
          setRequirement(equipment.requirement);
          setScope(equipment.scope);
          setCriticalAnalysisId(equipment.criticalAnalysisId ?? "");
          setIsActive(equipment.isActive);
          setPhotos(equipment.photos ?? []);
          setInitialSnapshot({
            name: equipment.name,
            manufacturerId: equipment.manufacturerId,
            model: equipment.model,
            technology: equipment.technology ?? "",
            requirement: equipment.requirement,
            scope: equipment.scope,
            criticalAnalysisId: equipment.criticalAnalysisId ?? "",
            isActive: equipment.isActive,
          });
        } else {
          setInitialSnapshot(emptySnapshot);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Não foi possível carregar os dados.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const canSubmit =
    name.trim() && manufacturerId && model.trim() && technology.trim() && requirement.trim() && criticalAnalysisId;

  const isDirty = useMemo(() => {
    const fieldsChanged =
      name !== initialSnapshot.name ||
      manufacturerId !== initialSnapshot.manufacturerId ||
      model !== initialSnapshot.model ||
      technology !== initialSnapshot.technology ||
      requirement !== initialSnapshot.requirement ||
      scope !== initialSnapshot.scope ||
      criticalAnalysisId !== initialSnapshot.criticalAnalysisId ||
      isActive !== initialSnapshot.isActive;

    return fieldsChanged || (!isEditing && pendingPhotos.length > 0);
  }, [
    name,
    manufacturerId,
    model,
    technology,
    requirement,
    scope,
    criticalAnalysisId,
    isActive,
    initialSnapshot,
    isEditing,
    pendingPhotos.length,
  ]);

  const requestLeave = (path: string) => {
    if (isDirty) {
      setPendingLeavePath(path);
      setIsLeaveConfirmOpen(true);
      return;
    }

    navigate(path);
  };

  const confirmLeave = () => {
    setIsLeaveConfirmOpen(false);
    if (pendingLeavePath) {
      navigate(pendingLeavePath);
    }
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!isEditing) {
      const previewUrl = URL.createObjectURL(file);
      setPendingPhotos((cur) => [...cur, file]);
      setPendingPhotoUrls((cur) => [...cur, previewUrl]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (!id) return;
    setPhotoError("");
    setIsUploadingPhoto(true);
    try {
      const photo = await uploadEquipmentPhoto(id, file, photos.length === 0);
      setPhotos((current) => [...current, photo]);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handlePendingPhotoDelete = (index: number) => {
    URL.revokeObjectURL(pendingPhotoUrls[index]);
    setPendingPhotos((cur) => cur.filter((_, i) => i !== index));
    setPendingPhotoUrls((cur) => cur.filter((_, i) => i !== index));
  };

  const handlePhotoDelete = async (photoId: string) => {
    if (!id) return;
    setPhotoError("");
    try {
      await deleteEquipmentPhoto(id, photoId);
      setPhotos((current) => current.filter((p) => p.id !== photoId));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível excluir a foto.");
    }
  };

  const handlePhotoPromote = async (photoId: string) => {
    if (!id) return;
    setPhotoError("");
    try {
      const promoted = await promoteEquipmentPhoto(id, photoId);
      setPhotos((current) =>
        current.map((p) => ({ ...p, isPrimary: p.id === promoted.id })),
      );
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível promover a foto.");
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha os dados obrigatórios do equipamento.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        manufacturerId,
        model: model.trim(),
        technology: technology.trim(),
        requirement: requirement.trim(),
        scope: scope.trim(),
        criticalAnalysisId,
        isActive,
      };

      if (isEditing && id) {
        await updateEquipment(id, payload);
        setMessage("Equipamento salvo com sucesso.");
      } else {
        const created = await createEquipment(payload);
        for (let i = 0; i < pendingPhotos.length; i++) {
          await uploadEquipmentPhoto(created.id, pendingPhotos[i], i === 0);
        }
        pendingPhotoUrls.forEach((u) => URL.revokeObjectURL(u));
        navigate(`/admin/equipamentos/${created.id}`);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível salvar o equipamento.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout title={isEditing ? "Editar Equipamento" : "Cadastro de Equipamentos"}>
      <button
        type="button"
        onClick={() => requestLeave("/admin/equipamentos")}
        className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para equipamentos
      </button>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            {isEditing ? "Editar Equipamento" : "Cadastrar Novo Equipamento"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Use fabricantes cadastrados no backend.
          </p>
        </div>
        {isEditing && isAdmin(session?.user.role) && (
          <Link
            to={`/admin/historico?entityName=Equipment&entityId=${id}`}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <History className="h-3.5 w-3.5" />
            Ver histórico
          </Link>
        )}
      </div>

      {message && (
        <p className="mx-auto mb-5 max-w-3xl rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {errorMessage && (
        <p className="mx-auto mb-5 max-w-3xl rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <p className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando equipamento...
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-6 lg:p-8"
        >
          <h2 className="mb-1 font-heading text-base font-semibold">Informações Gerais</h2>
          <p className="mb-6 text-xs text-muted-foreground">
            O campo Requirement possui limite de 40 caracteres no backend.
          </p>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nome do Equipamento</label>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex: Servidor de Dados R740"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Fabricante</label>
                <select
                  value={manufacturerId}
                  onChange={(event) => setManufacturerId(event.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                >
                  <option value="">Selecione um fabricante</option>
                  {manufacturers.map((manufacturer) => (
                    <option key={manufacturer.id} value={manufacturer.id}>
                      {manufacturer.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Modelo</label>
                <input
                  type="text"
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  placeholder="Ex: PowerEdge R740"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Tecnologia</label>
              <RichTextEditor
                value={technology}
                onChange={setTechnology}
                placeholder="Descreva a distinção de modelos, especificações e características do equipamento."
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Requirement</label>
              <textarea
                rows={2}
                maxLength={40}
                value={requirement}
                onChange={(event) => setRequirement(event.target.value)}
                placeholder="Requisitos técnicos"
                className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Descrição / Escopo <span className="font-normal text-muted-foreground">(opcional)</span>
              </label>
              <RichTextEditor
                value={scope}
                onChange={setScope}
                placeholder="Observação opcional com títulos, negrito, listas e detalhes técnicos."
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Análise Crítica</label>
              <select
                value={criticalAnalysisId}
                onChange={(event) => setCriticalAnalysisId(event.target.value)}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              >
                <option value="">Selecione uma análise crítica</option>
                {criticalAnalyses.map((analysis) => (
                  <option key={analysis.id} value={analysis.id}>
                    {analysis.title}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Não encontrou a análise certa?{" "}
                <Link to="/admin/analises-criticas" className="underline hover:text-foreground">
                  Cadastre uma nova
                </Link>
                .
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Equipamento ativo
            </label>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => requestLeave("/admin/equipamentos")}
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Salvando..." : "Salvar Equipamento"}
            </button>
          </div>
        </form>
      )}

      {!isLoading && (
        <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-border bg-card p-6 lg:p-8">
          <h2 className="mb-1 font-heading text-base font-semibold">Fotos do Equipamento</h2>
          <p className="mb-5 text-xs text-muted-foreground">
            Até 5 fotos por equipamento (JPEG, PNG ou WEBP, máximo 10 MB cada).
          </p>

          {photoError && (
            <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {photoError}
            </p>
          )}

          {!isEditing && pendingPhotos.length === 0 && (
            <p className="mb-3 text-xs text-muted-foreground">
              As fotos serão enviadas ao salvar o equipamento.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {isEditing
              ? photos.map((photo) => (
                  <div key={photo.id} className="group relative overflow-hidden rounded-lg border border-border">
                    <img src={photo.url} alt="Foto do equipamento" className="h-28 w-full object-cover" />
                    {photo.isPrimary && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Star className="h-2.5 w-2.5" />
                        Principal
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/50 px-2 py-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                      {!photo.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handlePhotoPromote(photo.id)}
                          className="text-[10px] font-medium text-white/90 hover:text-white"
                        >
                          Tornar principal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePhotoDelete(photo.id)}
                        className="ml-auto text-white/80 hover:text-red-400"
                        aria-label="Excluir foto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              : pendingPhotoUrls.map((url, i) => (
                  <div key={i} className="group relative overflow-hidden rounded-lg border border-border">
                    <img src={url} alt={`Preview ${i + 1}`} className="h-28 w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Star className="h-2.5 w-2.5" />
                        Principal
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1 bg-black/50 px-2 py-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handlePendingPhotoDelete(i)}
                        className="text-white/80 hover:text-red-400"
                        aria-label="Remover foto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
            }

            {(isEditing ? photos.length : pendingPhotos.length) < 5 && (
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="text-xs font-medium">
                  {isUploadingPhoto ? "Enviando..." : "Adicionar foto"}
                </span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handlePhotoUpload}
          />
        </div>
      )}

      <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-semibold text-blue-800">Contrato do backend</p>
          <p className="text-xs text-blue-700">
            Exclusões de fabricantes, equipamentos e serviços podem ser bloqueadas quando já
            existem vínculos cadastrados no backend.
          </p>
        </div>
      </div>

      <Dialog open={isLeaveConfirmOpen} onOpenChange={setIsLeaveConfirmOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Descartar alterações?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Você tem alterações não salvas neste equipamento. Se sair agora, elas serão perdidas.
          </p>
          <DialogFooter className="mt-4">
            <button
              type="button"
              onClick={() => setIsLeaveConfirmOpen(false)}
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
            >
              Continuar editando
            </button>
            <button
              type="button"
              onClick={confirmLeave}
              className="rounded-lg bg-destructive px-5 py-2.5 text-sm font-semibold text-destructive-foreground transition-opacity hover:opacity-90"
            >
              Descartar e sair
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default CadastrarEquipamento;
