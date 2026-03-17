import AdminLayout from "@/components/AdminLayout";
import { Upload, Info } from "lucide-react";

const CadastrarEquipamento = () => {
  return (
    <AdminLayout title="Cadastro de Equipamentos">
      {/* Breadcrumb */}
      <nav className="mb-4 text-xs text-muted-foreground">
        Início / Equipamentos / <span className="text-foreground">Novo Equipamento</span>
      </nav>

      <div className="mb-8">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Cadastrar Novo Equipamento</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preencha as informações detalhadas para registrar o novo ativo no inventário do sistema.
        </p>
      </div>

      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-card p-6 lg:p-8">
        {/* Informações Gerais */}
        <h2 className="mb-1 font-heading text-base font-semibold">Informações Gerais</h2>
        <p className="mb-6 text-xs text-muted-foreground">Dados básicos de identificação do equipamento.</p>

        <div className="space-y-5">
          {/* Nome */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Nome do Equipamento</label>
            <input
              type="text"
              placeholder="Ex: Servidor de Dados R740"
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
            />
          </div>

          {/* Fabricante + Modelo */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Fabricante</label>
              <select className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground">
                <option>Selecione um fabricante</option>
                <option>Dell</option>
                <option>HP</option>
                <option>Lenovo</option>
                <option>Cisco</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Modelo</label>
              <input
                type="text"
                placeholder="Ex: PowerEdge R740"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
          </div>

          {/* Número de Série + Categoria */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Número de Série (S/N)</label>
              <input
                type="text"
                placeholder="Ex: ABC-123456-XYZ"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Categoria</label>
              <select className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground">
                <option>Selecione uma categoria</option>
                <option>Servidor</option>
                <option>Switch</option>
                <option>Roteador</option>
                <option>Storage</option>
              </select>
            </div>
          </div>
        </div>

        {/* Especificações Adicionais */}
        <h2 className="mb-1 mt-8 font-heading text-base font-semibold">Especificações Adicionais</h2>

        <div className="mt-4 space-y-5">
          {/* Data + Valor */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Data de Aquisição</label>
              <input
                type="date"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Valor de Ativo (BRL)</label>
              <input
                type="text"
                placeholder="R$ 0,00"
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
              />
            </div>
          </div>

          {/* Observações */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Observações Técnicas</label>
            <textarea
              rows={3}
              placeholder="Detalhes sobre garantia, localização física ou requisitos especiais..."
              className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground"
            />
          </div>

          {/* Upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Foto do Equipamento</label>
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border py-8 text-center transition-colors hover:border-muted-foreground/50">
              <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
              <p className="text-sm font-medium text-muted-foreground">Clique para fazer upload ou arraste o arquivo</p>
              <p className="mt-1 text-xs text-muted-foreground">PNG, JPG ou PDF (Máx. 5MB)</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex items-center justify-end gap-3">
          <button className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent">
            Cancelar
          </button>
          <button className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90">
            ✦ Salvar Equipamento
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-semibold text-blue-800">Dica de registro</p>
          <p className="text-xs text-blue-700">
            Ao salvar, um QR Code único será gerado automaticamente para facilitar a identificação física deste equipamento durante as auditorias.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CadastrarEquipamento;
