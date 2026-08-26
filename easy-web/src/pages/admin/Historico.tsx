import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { History, X } from "lucide-react";
import { AuditLogDto, getAuditLogs } from "@/lib/catalog";

const ENTITY_OPTIONS = [
  { value: "", label: "Todas as entidades" },
  { value: "Equipment", label: "Equipamento" },
  { value: "Service", label: "Serviço" },
  { value: "Manufacturer", label: "Fabricante" },
  { value: "CriticalAnalysis", label: "Análise Crítica" },
  { value: "Client", label: "Cliente" },
  { value: "Proposal", label: "Proposta" },
  { value: "User", label: "Usuário" },
];

const ACTION_LABELS: Record<AuditLogDto["action"], string> = {
  Created: "Criado",
  Updated: "Atualizado",
  Deleted: "Excluído",
};

const ACTION_STYLES: Record<AuditLogDto["action"], string> = {
  Created: "bg-emerald-100 text-emerald-700",
  Updated: "bg-amber-100 text-amber-700",
  Deleted: "bg-red-100 text-red-600",
};

const entityLabel = (entityName: string) =>
  ENTITY_OPTIONS.find((option) => option.value === entityName)?.label ?? entityName;

const formatDateTime = (value: string) => new Date(value).toLocaleString("pt-BR");

const Historico = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const entityName = searchParams.get("entityName") ?? "";
  const entityId = searchParams.get("entityId") ?? "";

  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage("");

    getAuditLogs({ entityName: entityName || undefined, entityId: entityId || undefined, pageSize: 200 })
      .then((items) => {
        if (isMounted) {
          setLogs(items);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Não foi possível carregar o histórico.",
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
  }, [entityName, entityId]);

  const hasFilters = entityName !== "" || entityId !== "";

  const updateFilter = (key: "entityName" | "entityId", value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams(new URLSearchParams());

  const filteredEntityLabel = useMemo(
    () => (entityName ? entityLabel(entityName) : null),
    [entityName],
  );

  return (
    <AdminLayout title="Histórico">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Histórico de Alterações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Auditoria de criação, edição e exclusão de cadastros no sistema.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={entityName}
          onChange={(event) => updateFilter("entityName", event.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none"
        >
          {ENTITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={entityId}
          onChange={(event) => updateFilter("entityId", event.target.value)}
          placeholder="Filtrar por ID do registro..."
          className="w-72 rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
        />

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            Limpar filtros
          </button>
        )}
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
                <th className="px-6 py-4">Data/Hora</th>
                <th className="px-6 py-4">Entidade</th>
                <th className="px-6 py-4">Ação</th>
                <th className="px-6 py-4">Campo</th>
                <th className="px-6 py-4">Alteração</th>
                <th className="px-6 py-4">Usuário</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={6}>
                    Carregando histórico...
                  </td>
                </tr>
              )}

              {!isLoading && logs.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={6}>
                    Nenhuma alteração encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                      {formatDateTime(log.changedAt)}
                    </td>
                    <td className="px-6 py-4 font-medium">{entityLabel(log.entityName)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${ACTION_STYLES[log.action]}`}
                      >
                        {ACTION_LABELS[log.action]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{log.propertyName ?? "—"}</td>
                    <td className="max-w-96 px-6 py-4 text-muted-foreground">
                      {log.propertyName ? (
                        <span className="break-words">
                          <span className="line-through">{log.oldValue || "vazio"}</span>
                          {" → "}
                          <span className="text-foreground">{log.newValue || "vazio"}</span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{log.changedByUserName}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            {filteredEntityLabel
              ? `Mostrando ${logs.length} alterações em ${filteredEntityLabel}`
              : `Mostrando ${logs.length} alterações`}
          </p>
          <History className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
    </AdminLayout>
  );
};

export default Historico;
