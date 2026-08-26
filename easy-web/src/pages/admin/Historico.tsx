import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { ChevronLeft, ChevronRight, History, Search, X } from "lucide-react";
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

const formatDateTime = (value: string) => new Date(value).toLocaleString("pt-BR");

const matchesSearch = (log: AuditLogDto, term: string) =>
  [
    getAuditEntityLabel(log.entityName),
    log.propertyName,
    log.oldValue,
    log.newValue,
    log.changedByUserName,
  ]
    .filter(Boolean)
    .some((value) => value!.toLowerCase().includes(term));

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
  const visibleLogs = term ? logs.filter((log) => matchesSearch(log, term)) : logs;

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
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 md:w-72">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar nesta página (campo, valor, usuário)..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <select
          value={entityName}
          onChange={(event) => updateFilter("entityName", event.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none"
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
                    className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                      {formatDateTime(log.changedAt)}
                    </td>
                    <td className="px-6 py-4 font-medium">{getAuditEntityLabel(log.entityName)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getAuditActionClass(log.action)}`}
                      >
                        {getAuditActionLabel(log.action)}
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
