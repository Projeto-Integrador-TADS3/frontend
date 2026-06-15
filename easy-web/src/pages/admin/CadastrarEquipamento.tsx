import { useEffect, useState } from "react";
import { ArrowLeft, Info, Save } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import RichTextEditor from "@/components/RichTextEditor";
import {
  createEquipment,
  EquipmentDto,
  getEquipment,
  getManufacturers,
  ManufacturerDto,
  updateEquipment,
} from "@/lib/catalog";

const CadastrarEquipamento = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const [name, setName] = useState("");
  const [manufacturerId, setManufacturerId] = useState("");
  const [model, setModel] = useState("");
  const [requirement, setRequirement] = useState("");
  const [scope, setScope] = useState("");
  const [riskAnalysis, setRiskAnalysis] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [manufacturers, setManufacturers] = useState<ManufacturerDto[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      try {
        const manufacturerItems = await getManufacturers();

        if (!isMounted) return;
        setManufacturers(manufacturerItems);

        if (id) {
          const equipment = await getEquipment(id);

          if (!isMounted) return;
          setName(equipment.name);
          setManufacturerId(equipment.manufacturerId);
          setModel(equipment.model);
          setRequirement(equipment.requirement);
          setScope(equipment.scope);
          setRiskAnalysis(equipment.riskAnalysis ?? "");
          setIsActive(equipment.isActive);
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
    name.trim() && manufacturerId && model.trim() && requirement.trim() && scope.trim() && riskAnalysis.trim();

  const resetEquipmentForm = () => {
    setName("");
    setManufacturerId("");
    setModel("");
    setRequirement("");
    setScope("");
    setRiskAnalysis("");
    setIsActive(true);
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
        requirement: requirement.trim(),
        scope: scope.trim(),
        riskAnalysis: riskAnalysis.trim(),
        isActive,
      };

      if (isEditing && id) {
        await updateEquipment(id, payload);
      } else {
        await createEquipment(payload);
      }

      setMessage("Equipamento salvo com sucesso.");

      if (!isEditing) {
        resetEquipmentForm();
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
        onClick={() => navigate("/admin/equipamentos")}
        className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para equipamentos
      </button>

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {isEditing ? "Editar Equipamento" : "Cadastrar Novo Equipamento"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use fabricantes cadastrados no backend.
        </p>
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
              <label className="mb-1.5 block text-sm font-medium">Descrição / Escopo</label>
              <RichTextEditor
                value={scope}
                onChange={setScope}
                placeholder="Descreva o escopo com títulos, negrito, listas e observações técnicas."
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Análise de Risco</label>
              <RichTextEditor
                value={riskAnalysis}
                onChange={setRiskAnalysis}
                placeholder="Descreva a análise de risco do equipamento."
              />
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
              onClick={() => navigate("/admin/equipamentos")}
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
    </AdminLayout>
  );
};

export default CadastrarEquipamento;
