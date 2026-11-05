import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  EntityVersionDto,
  formatDateTime,
  getAuditEntityLabel,
  getEntityVersions,
} from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";

const MONEY_KEY = /(price|rate|revenue|total|weight)/i;
const HIDDEN_KEYS = new Set(["id", "$id", "$type"]);

const FIELD_LABELS: Record<string, string> = {
  name: "Nome",
  tradeName: "Nome fantasia",
  title: "Título",
  content: "Conteúdo",
  description: "Descrição",
  model: "Modelo",
  requirement: "Requisito",
  scope: "Escopo",
  manufacturerId: "Fabricante (ID)",
  manufacturerName: "Fabricante",
  criticalAnalysisId: "Análise crítica (ID)",
  isActive: "Ativo",
  technologies: "Tecnologias",
  contacts: "Contatos",
  roleHours: "Horas por função",
  role: "Função",
  hours: "Horas",
  engineerHours: "Horas do engenheiro",
  technicianHours: "Horas do técnico",
  deadlineDays: "Prazo (dias)",
  type: "Tipo",
  equipmentId: "Equipamento (ID)",
  cnpj: "CNPJ",
  stateRegistration: "Inscrição estadual",
  municipalRegistration: "Inscrição municipal",
  email: "E-mail",
  phone: "Telefone",
  website: "Site",
  segment: "Segmento",
  zipCode: "CEP",
  street: "Logradouro",
  number: "Número",
  complement: "Complemento",
  district: "Bairro",
  city: "Cidade",
  state: "UF",
  address: "Endereço",
  notes: "Observações",
  version: "Versão",
  createdAt: "Criado em",
  updatedAt: "Atualizado em",
};

const labelFor = (key: string) => FIELD_LABELS[key] ?? key;

const isHtml = (value: string) => /<\/?[a-z][\s\S]*>/i.test(value);

const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value);

const unwrap = (value: unknown): unknown => {
  if (value && typeof value === "object" && !Array.isArray(value) && "$values" in value) {
    return (value as { $values?: unknown[] }).$values ?? [];
  }
  return value;
};

const PrimitiveValue = ({ value }: { value: unknown }) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  if (typeof value === "boolean") {
    return <span>{value ? "Sim" : "Não"}</span>;
  }
  if (typeof value === "string" && isHtml(value)) {
    return (
      <div
        className="prose prose-sm max-w-none text-sm"
        dangerouslySetInnerHTML={{ __html: value }}
      />
    );
  }
  if (typeof value === "string" && isIsoDate(value)) {
    return <span>{formatDateTime(value)}</span>;
  }
  return <span className="break-words">{String(value)}</span>;
};

const SnapshotValue = ({ value, canSeePrices }: { value: unknown; canSeePrices: boolean }) => {
  const resolved = unwrap(value);

  if (Array.isArray(resolved)) {
    if (resolved.length === 0) {
      return <span className="text-muted-foreground">Nenhum item</span>;
    }
    return (
      <ul className="space-y-1.5">
        {resolved.map((entry, index) => (
          <li key={index} className="rounded-md border border-border bg-background px-3 py-2">
            {entry && typeof entry === "object" ? (
              <SnapshotFields
                snapshot={entry as Record<string, unknown>}
                canSeePrices={canSeePrices}
                compact
              />
            ) : (
              <PrimitiveValue value={entry} />
            )}
          </li>
        ))}
      </ul>
    );
  }

  if (resolved && typeof resolved === "object") {
    return (
      <div className="rounded-md border border-border bg-background px-3 py-2">
        <SnapshotFields
          snapshot={resolved as Record<string, unknown>}
          canSeePrices={canSeePrices}
          compact
        />
      </div>
    );
  }

  return <PrimitiveValue value={resolved} />;
};

const SnapshotFields = ({
  snapshot,
  canSeePrices,
  compact = false,
}: {
  snapshot: Record<string, unknown>;
  canSeePrices: boolean;
  compact?: boolean;
}) => {
  const entries = Object.entries(snapshot).filter(
    ([key]) => !HIDDEN_KEYS.has(key) && (canSeePrices || !MONEY_KEY.test(key)),
  );

  if (entries.length === 0) {
    return <span className="text-xs text-muted-foreground">Sem dados</span>;
  }

  return (
    <dl className={`grid gap-x-4 ${compact ? "gap-y-1 text-xs" : "gap-y-2 text-sm"} sm:grid-cols-[160px_1fr]`}>
      {entries.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="font-medium text-muted-foreground">{labelFor(key)}</dt>
          <dd className="min-w-0">
            <SnapshotValue value={value} canSeePrices={canSeePrices} />
          </dd>
        </div>
      ))}
    </dl>
  );
};

const VersionRow = ({ version, canSeePrices }: { version: EntityVersionDto; canSeePrices: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <li className="rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3">
          <Badge variant="outline">v{version.version}</Badge>
          <div>
            <p className="text-sm font-medium">{version.changedByUserName || "Sistema"}</p>
            <p className="text-xs text-muted-foreground">{formatDateTime(version.changedAt)}</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {isOpen && (
        <div className="border-t border-border px-4 py-3">
          <SnapshotFields snapshot={version.snapshot ?? {}} canSeePrices={canSeePrices} />
        </div>
      )}
    </li>
  );
};

interface VersionHistoryDialogProps {
  entityName: string;
  entityId: string;
  title?: string;
  /** Use a compact icon-only trigger (for table rows). */
  iconOnly?: boolean;
  className?: string;
}

const VersionHistoryDialog = ({
  entityName,
  entityId,
  title,
  iconOnly = false,
  className,
}: VersionHistoryDialogProps) => {
  const [open, setOpen] = useState(false);
  const { canSeePrices } = useCanSeePrices();
  const versionsQuery = useQuery({
    queryKey: queryKeys.versions(entityName, entityId),
    queryFn: () => getEntityVersions(entityName, entityId),
    enabled: open && Boolean(entityId),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {iconOnly ? (
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            className={
              className ??
              "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            }
            aria-label="Ver versões"
            title="Versões"
          >
            <Layers className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            className={
              className ??
              "flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            <Layers className="h-3.5 w-3.5" />
            Versões
          </button>
        )}
      </DialogTrigger>
      <DialogContent
        className="max-h-[85vh] max-w-2xl overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Versões {title ? `— ${title}` : ""}</DialogTitle>
          <DialogDescription>
            {getAuditEntityLabel(entityName)}: cada alteração gera uma foto completa do cadastro.
          </DialogDescription>
        </DialogHeader>

        {versionsQuery.isLoading && (
          <p className="py-6 text-center text-sm text-muted-foreground">Carregando versões...</p>
        )}
        {versionsQuery.isError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {versionsQuery.error instanceof Error
              ? versionsQuery.error.message
              : "Não foi possível carregar as versões."}
          </p>
        )}
        {versionsQuery.data && versionsQuery.data.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma versão registrada.
          </p>
        )}
        {versionsQuery.data && versionsQuery.data.length > 0 && (
          <ul className="space-y-2">
            {versionsQuery.data.map((version) => (
              <VersionRow key={version.id} version={version} canSeePrices={canSeePrices} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default VersionHistoryDialog;
