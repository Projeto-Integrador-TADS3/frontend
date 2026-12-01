import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { ChevronLeft, ChevronRight, History, Search, X } from "lucide-react";
import {
  buildAuditSearchText,
  formatAuditDateTime,
  formatAuditValue,
  getAuditPropertyLabel,
  isHiddenAuditRow,
} from "@/lib/audit-format";
import {
  AUDIT_ENTITIES,
  AuditLogDto,
  getAuditActionClass,
  getAuditActionLabel,
  getAuditEntityLabel,
  getAuditLogs,
} from "@/lib/catalog";

const ENTITY_FILTER_OPTIONS = [
  { value: "", label: "Todas as entidades" },
  ...Object.values(AUDIT_ENTITIES).map((value) => ({ value, label: getAuditEntityLabel(value) })),
];

const PAGE_SIZE = 50;

const matchesSearch = (log: AuditLogDto, term: string) =>
  buildAuditSearchText(log, getAuditEntityLabel(log.entityName)).includes(term);

/** Um lado da alteração: valor traduzido, resumo neutro para JSON e "ver mais" para texto longo. */
const AuditValue = ({
  propertyName,
  raw,
  className,
}: {
  propertyName: string;
  raw: string | null;
  className?: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  const value = formatAuditValue(propertyName, raw);

  if (value.kind === "empty") {
    return <span className="italic text-muted-foreground">vazio</span>;
  }
  if (value.kind === "structured") {
    return <span className="italic text-muted-foreground">{value.text}</span>;
  }
  if (value.kind === "long") {
    return (
      <span>
        <span className={`whitespace-pre-wrap break-words ${className ?? ""}`}>{expanded ? value.full : value.text}</span>{" "}
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="text-xs font-medium text-foreground underline underline-offset-2"
        >
          {expanded ? "ver menos" : "ver mais"}
        </button>
      </span>
    );
  }
  return (
    <span className={className} title={value.full}>
      {value.text}
    </span>
  );
};

const Historico = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const entityName = searchParams.get("entityName") ?? "";
  const entityId = searchParams.get("entityId") ?? "";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setPage(1);
  }, [entityName, entityId]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage("");

    getAuditLogs({
      entityName: entityName || undefined,
      entityId: entityId || undefined,
      page,
      pageSize: PAGE_SIZE,
    })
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
  }, [entityName, entityId, page]);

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
    () => (entityName ? getAuditEntityLabel(entityName) : null),
    [entityName],
  );

  const term = search.trim().toLowerCase();
  // Colunas técnicas (JSON, segredos) nunca aparecem; linhas antigas ainda existem no banco.
  const readableLogs = useMemo(() => logs.filter((log) => !isHiddenAuditRow(log)), [logs]);
  const visibleLogs = term ? readableLogs.filter((log) => matchesSearch(log, term)) : readableLogs;

  const canGoPrevious = page > 1;
  const canGoNext = logs.length === PAGE_SIZE;

  return (
    <AdminLayout title="Histórico">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Histórico de Alterações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Auditoria de criação, edição e exclusão de cadastros no sistema.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-input bg-card px-4 py-2.5 md:w-80">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar campo, valor ou usuário..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <select
          value={entityName}
          onChange={(event) => updateFilter("entityName", event.target.value)}
          className="rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none"
        >
          {ENTITY_FILTER_OPTIONS.map((option) => (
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
          className="w-72 rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
        />

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1.5 rounded-lg border border-input px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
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
          <table className="w-full min-w-[960px] table-fixed text-sm">
            <colgroup>
              <col className="w-36" />
              <col className="w-44" />
              <col className="w-28" />
              <col className="w-52" />
              <col />
              <col className="w-40" />
            </colgroup>
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Data/Hora</th>
                <th className="px-4 py-3">Entidade</th>
                <th className="px-4 py-3">Ação</th>
                <th className="px-4 py-3">Campo</th>
                <th className="px-4 py-3">Alteração</th>
                <th className="px-4 py-3">Usuário</th>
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

              {!isLoading && visibleLogs.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-muted-foreground" colSpan={6}>
                    Nenhuma alteração encontrada.
                  </td>
                </tr>
              )}

              {!isLoading &&
                visibleLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-border align-top last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted-foreground">
                      {formatAuditDateTime(log.changedAt)}
                    </td>
                    <td className="px-4 py-3 font-medium">{getAuditEntityLabel(log.entityName)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getAuditActionClass(log.action)}`}
                      >
                        {getAuditActionLabel(log.action)}
                      </span>
                    </td>
                    <td className="break-words px-4 py-3">
                      {log.propertyName ? getAuditPropertyLabel(log.entityName, log.propertyName) : "—"}
                    </td>
                    <td className="break-words px-4 py-3 align-top">
                      {log.propertyName ? (
                        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <AuditValue
                            propertyName={log.propertyName}
                            raw={log.oldValue}
                            className="text-muted-foreground line-through"
                          />
                          <span aria-hidden="true" className="text-muted-foreground">
                            →
                          </span>
                          <AuditValue propertyName={log.propertyName} raw={log.newValue} className="text-foreground" />
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="break-words px-4 py-3 text-muted-foreground">{log.changedByUserName}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">
            {filteredEntityLabel
              ? `Página ${page} — ${visibleLogs.length} alterações em ${filteredEntityLabel}`
              : `Página ${page} — ${visibleLogs.length} alterações`}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canGoPrevious || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-sm font-medium text-background">
              {page}
            </span>
            <button
              type="button"
              disabled={!canGoNext || isLoading}
              onClick={() => setPage((current) => current + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <History className="ml-2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Historico;
