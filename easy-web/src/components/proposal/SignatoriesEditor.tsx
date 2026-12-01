import { ArrowDown, ArrowUp, Plus, Trash2, UserPlus } from "lucide-react";
import type { DocumentSignatoryDto, UserDto } from "@/lib/catalog";
import { moveItem } from "@/lib/clause-list";
import { MAX_SIGNATORIES } from "@/lib/document-limits";

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";
const iconButton =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30";
const addButton =
  "inline-flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40";

const Label = ({ children }: { children: React.ReactNode }) => (
  <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium">{children}</span>
);

interface SignatoriesEditorProps {
  signatories: DocumentSignatoryDto[];
  /** Engenheiros cadastrados que ainda não estão na lista, para adicionar com um clique. */
  engineers: UserDto[];
  onChange: (signatories: DocumentSignatoryDto[]) => void;
}

/** Responsáveis técnicos que assinam o documento, na ordem em que aparecem. O responsável comercial sai sozinho. */
const SignatoriesEditor = ({ signatories, engineers, onChange }: SignatoriesEditorProps) => {
  const patch = (index: number, changes: Partial<DocumentSignatoryDto>) =>
    onChange(signatories.map((s, i) => (i === index ? { ...s, ...changes } : s)));
  const full = signatories.length >= MAX_SIGNATORIES;

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Quem assina o documento como responsável técnico, na ordem abaixo. O responsável comercial é sempre quem
        emitiu a proposta e sai automaticamente.
      </p>

      {signatories.length === 0 && (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
          Nenhum responsável técnico. O documento sai só com o responsável comercial e o aceite do cliente.
        </p>
      )}

      <ul className="space-y-3">
        {signatories.map((signatory, index) => (
          <li key={index} className="rounded-lg border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <Label>Nome *</Label>
                <input className={inputClass} value={signatory.name} maxLength={120} onChange={(e) => patch(index, { name: e.target.value })} />
              </label>
              <label className="block">
                <Label>Cargo</Label>
                <input className={inputClass} value={signatory.title} maxLength={120} placeholder="Engenheiro responsável" onChange={(e) => patch(index, { title: e.target.value })} />
              </label>
              <label className="block">
                <Label>Registro profissional</Label>
                <input className={inputClass} value={signatory.registration} maxLength={60} placeholder="CREA-SP 000000/D" onChange={(e) => patch(index, { registration: e.target.value })} />
              </label>
            </div>
            <div className="mt-2 flex justify-end gap-1">
              <button type="button" className={iconButton} aria-label="Mover para cima" disabled={index === 0} onClick={() => onChange(moveItem(signatories, index, -1))}>
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" className={iconButton} aria-label="Mover para baixo" disabled={index === signatories.length - 1} onClick={() => onChange(moveItem(signatories, index, 1))}>
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" className={`${iconButton} hover:!text-destructive`} aria-label="Remover responsável" onClick={() => onChange(signatories.filter((_, i) => i !== index))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={addButton} disabled={full} onClick={() => onChange([...signatories, { name: "", title: "", registration: "" }])}>
          <Plus className="h-4 w-4" />
          Adicionar responsável
        </button>
        {engineers.length > 0 && !full && (
          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
            <UserPlus className="h-4 w-4" />
            <select
              className="rounded-lg border border-input bg-background px-2 py-2 text-xs"
              value=""
              onChange={(e) => {
                const user = engineers.find((u) => u.id === e.target.value);
                if (user) onChange([...signatories, { name: user.name, title: "Engenheiro", registration: "" }]);
              }}
            >
              <option value="">Adicionar engenheiro cadastrado…</option>
              {engineers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="text-xs text-muted-foreground">
          {signatories.length}/{MAX_SIGNATORIES}
        </span>
      </div>
    </>
  );
};

export default SignatoriesEditor;
