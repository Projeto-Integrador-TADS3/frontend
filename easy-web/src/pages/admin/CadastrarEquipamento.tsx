import { useState } from "react";
import { Info, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { createEquipment, createService } from "@/lib/catalog";

const CadastrarEquipamento = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [manufacturerId, setManufacturerId] = useState("");
  const [model, setModel] = useState("");
  const [requirement, setRequirement] = useState("");
  const [scope, setScope] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [serviceDescription, setServiceDescription] = useState("");
  const [servicePrice, setServicePrice] = useState("");
  const [serviceDeadlineDays, setServiceDeadlineDays] = useState("");
  const [serviceType, setServiceType] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const hasService =
    serviceDescription.trim() || servicePrice.trim() || serviceDeadlineDays.trim();
  const canSubmit =
    name.trim() && manufacturerId.trim() && model.trim() && requirement.trim() && scope.trim();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Preencha os dados obrigatorios do equipamento.");
      return;
    }

    setIsSubmitting(true);

    try {
      const equipment = await createEquipment({
        name: name.trim(),
        manufacturerId: manufacturerId.trim(),
        model: model.trim(),
        requirement: requirement.trim(),
        scope: scope.trim(),
        isActive,
      });

      if (hasService) {
        if (!serviceDescription.trim() || !servicePrice || !serviceDeadlineDays) {
          throw new Error("Preencha todos os campos do servico inicial.");
        }

        await createService({
          equipmentId: equipment.id,
          description: serviceDescription.trim(),
          price: Number(servicePrice),
          deadlineDays: Number(serviceDeadlineDays),
          type: Number(serviceType),
        });
      }

      setMessage(
        hasService
          ? "Equipamento e servico cadastrados com sucesso."
          : "Equipamento cadastrado com sucesso.",
      );
      setName("");
      setManufacturerId("");
      setModel("");
      setRequirement("");
      setScope("");
      setIsActive(true);
      setServiceDescription("");
      setServicePrice("");
      setServiceDeadlineDays("");
      setServiceType("0");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Nao foi possivel salvar o equipamento.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Cadastro de Equipamentos">
      <nav className="mb-4 text-xs text-muted-foreground">
        Inicio / Equipamentos / <span className="text-foreground">Novo Equipamento</span>
      </nav>

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Cadastrar Novo Equipamento
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registre o equipamento no catalogo usando os dados esperados pelo backend.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-6 lg:p-8"
      >
        <h2 className="mb-1 font-heading text-base font-semibold">
          Informacoes Gerais
        </h2>
        <p className="mb-6 text-xs text-muted-foreground">
          O fabricante precisa ser informado pelo ID cadastrado no backend.
        </p>

        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Nome do Equipamento
            </label>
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
              <label className="mb-1.5 block text-sm font-medium">
                ID do Fabricante
              </label>
              <input
                type="text"
                value={manufacturerId}
                onChange={(event) => setManufacturerId(event.target.value)}
                placeholder="GUID do fabricante"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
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
              rows={3}
              value={requirement}
              onChange={(event) => setRequirement(event.target.value)}
              placeholder="Requisitos tecnicos do equipamento"
              className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Scope</label>
            <textarea
              rows={3}
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              placeholder="Escopo de uso ou atendimento"
              className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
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

        <h2 className="mb-1 mt-8 font-heading text-base font-semibold">
          Servico inicial
        </h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Opcional. Se preenchido, sera cadastrado apos a criacao do equipamento.
        </p>

        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Descricao</label>
            <input
              type="text"
              value={serviceDescription}
              onChange={(event) => setServiceDescription(event.target.value)}
              placeholder="Ex: Instalacao e setup inicial"
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Preco</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={servicePrice}
                onChange={(event) => setServicePrice(event.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Prazo</label>
              <input
                type="number"
                min="1"
                value={serviceDeadlineDays}
                onChange={(event) => setServiceDeadlineDays(event.target.value)}
                placeholder="Dias"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tipo</label>
              <select
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value)}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              >
                <option value="0">Tipo 0</option>
                <option value="1">Tipo 1</option>
                <option value="2">Tipo 2</option>
              </select>
            </div>
          </div>
        </div>

        {message && (
          <p className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {message}
          </p>
        )}

        {errorMessage && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage}
          </p>
        )}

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

      <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-semibold text-blue-800">Dica de registro</p>
          <p className="text-xs text-blue-700">
            A listagem ainda permanece mockada porque o controller enviado nao expoe um
            endpoint de busca geral de equipamentos ou servicos.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CadastrarEquipamento;
