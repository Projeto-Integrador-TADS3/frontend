import { useEffect, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSearch,
  Loader2,
  Lock,
  Trash2,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { EmptyState } from "@/components/dashboard/DashboardUI";
import ProposalFiltersBar from "@/components/filters/ProposalFiltersBar";
import DeliverableChips from "@/components/proposal/DeliverableChips";
import ProposalDetailView from "@/components/proposal/ProposalDetailView";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  PAGE_SIZE_OPTIONS,
  useProposalFilters,
  useProposalListParams,
} from "@/hooks/use-proposal-filters";
import {
  proposalValue,
  deleteProposal,
  exportProposals,
  formatDate,
  formatHours,
  formatNumber,
  getProposalList,
  getProposalStageLabel,
  getProposalStatusClass,
  getProposalStatusLabel,
  type ProposalListItemDto,
  type ProposalListTotalsDto,
  type ProposalSort,
  type ProposalSortKey,
} from "@/lib/catalog";
import { LIST_FIELDS } from "@/lib/proposal-filters";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";
import { canManagePricing } from "@/lib/roles";
import { cn } from "@/lib/utils";
import NatelBadge from "@/components/proposal/NatelBadge";

/** Keys that start descending on first click (biggest / newest first). */
const DESC_FIRST: ProposalSortKey[] = ["createdAt", "value", "quantity"];

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const isOverdue = (item: ProposalListItemDto) =>
  Number(item.status) === 2 &&
  Number(item.stage) !== 4 &&
  Boolean(item.expectedDeliveryAt) &&
  new Date(item.expectedDeliveryAt as string) < startOfToday();

const SortHeader = ({
  label,
  sortKey,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: ProposalSortKey;
  sort: ProposalSort;
  onSort: (sort: ProposalSort) => void;
  align?: "left" | "right";
}) => {
  const active = sort === sortKey || sort === `-${sortKey}`;
  const descending = sort === `-${sortKey}`;
  const Icon = !active ? ArrowUpDown : descending ? ArrowDown : ArrowUp;

  const handleClick = () => {
    if (!active) {
      onSort(DESC_FIRST.includes(sortKey) ? `-${sortKey}` : sortKey);
    } else {
      onSort(descending ? sortKey : `-${sortKey}`);
    }
  };

  return (
    <th
      className={cn("px-4 py-3", align === "right" && "text-right")}
      aria-sort={active ? (descending ? "descending" : "ascending") : "none"}
    >
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap uppercase tracking-wider transition-colors hover:text-foreground",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon className={cn("h-3 w-3", !active && "opacity-40")} />
      </button>
    </th>
  );
};

const hasDiscount = (item: ProposalListItemDto) =>
  item.finalPrice !== undefined && item.totalPrice !== undefined && item.finalPrice < item.totalPrice;

const TotalsStrip = ({
  totals,
  canSeePrices,
  money,
}: {
  totals: ProposalListTotalsDto;
  canSeePrices: boolean;
  money: (value: number | null | undefined) => string | null;
}) => {
  const cells: { label: string; value: string; className?: string }[] = [
    { label: "Propostas", value: formatNumber(totals.count) },
    { label: "Emitidas", value: formatNumber(totals.issued), className: "text-amber-700" },
    { label: "Aprovadas", value: formatNumber(totals.approved), className: "text-emerald-700" },
    { label: "Reprovadas", value: formatNumber(totals.rejected), className: "text-red-600" },
    { label: "Qtd. equipamentos", value: formatNumber(totals.totalEquipmentQuantity) },
    { label: "Amostras", value: formatNumber(totals.totalSampleQuantity) },
    { label: "Horas eng.", value: formatHours(totals.engineerHours) },
    { label: "Horas téc.", value: formatHours(totals.technicianHours) },
  ];

  if (canSeePrices) {
    const finalValue = proposalValue(totals);
    const final = money(finalValue);
    const gross = money(totals.totalPrice);
    const approved = money(totals.approvedPrice);
    // Valor bruto só aparece quando houve desconto em alguma proposta do filtro.
    if (gross && finalValue !== undefined && totals.totalPrice !== undefined && finalValue < totals.totalPrice)
      cells.push({ label: "Valor bruto", value: gross, className: "text-muted-foreground" });
    if (final) cells.push({ label: "Valor final", value: final });
    if (approved) cells.push({ label: "Valor aprovado", value: approved, className: "text-emerald-700" });
  }

  // Duas linhas equilibradas no desktop (ex.: 11 células -> 6 + 5). As bordas
  // internas vêm de border-r/border-b em cada célula; o contêiner externo recorta
  // a última coluna/linha (margem negativa), então não há borda dupla nem sobra.
  const desktopColumns = Math.ceil(cells.length / 2);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card [container-type:inline-size]">
      <div
        className="-mb-px -mr-px grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] lg:[grid-template-columns:repeat(var(--totals-cols),minmax(0,1fr))]"
        style={{ "--totals-cols": desktopColumns } as CSSProperties}
      >
        {cells.map((cell) => (
          <div key={cell.label} className="min-w-0 border-b border-r border-border px-3 py-3 xl:px-4">
            <p className="text-xs leading-tight text-muted-foreground">{cell.label}</p>
            <p
              className={cn(
                "mt-1 break-words font-heading text-[length:clamp(0.75rem,1.7cqw,1rem)] font-bold leading-tight tabular-nums",
                cell.className,
              )}
            >
              {cell.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

const PropostaList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const canManage = canManagePricing(session?.user.role);
  const { canSeePrices, money } = useCanSeePrices();
  const [errorMessage, setErrorMessage] = useState("");

  const { filters, apiFilters, isFiltered, setFilters, resetFilters } = useProposalFilters({
    defaultPeriod: "all",
    fields: LIST_FIELDS,
  });
  const { sort, page, pageSize, setSort, setPage, setPageSize } = useProposalListParams();
  // `value` sorting is ignored by the API for Engenheiro; never send it.
  const effectiveSort: ProposalSort =
    !canSeePrices && (sort === "value" || sort === "-value") ? "-createdAt" : sort;
  const listParams = { ...apiFilters, sort: effectiveSort, page, pageSize };

  const listQuery = useQuery({
    queryKey: queryKeys.proposalList(listParams),
    queryFn: () => getProposalList(listParams),
    refetchInterval: LIVE_REFETCH_INTERVAL,
    placeholderData: (previous) => previous,
  });
  const list = listQuery.data;
  const items = list?.items ?? [];

  const deleteMutation = useMutation({
    mutationFn: (proposal: ProposalListItemDto) => deleteProposal(proposal.id),
    onMutate: () => setErrorMessage(""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverviewRoot });
    },
    onError: (error) =>
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível excluir a proposta.",
      ),
  });

  const exportMutation = useMutation({
    mutationFn: () => exportProposals({ ...apiFilters, sort: effectiveSort }),
    onMutate: () => setErrorMessage(""),
    onError: (error) =>
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível exportar as propostas.",
      ),
  });

  const handleDelete = (proposal: ProposalListItemDto) => {
    const confirmed = window.confirm(
      `Excluir a proposta ${proposal.code}? Todas as revisões deste código serão apagadas.`,
    );
    if (confirmed) deleteMutation.mutate(proposal);
  };

  // Page past the end (e.g. after a delete or a live update): go to the last page.
  useEffect(() => {
    if (list && list.totalPages > 0 && page > list.totalPages) setPage(list.totalPages);
  }, [list, page, setPage]);

  const totalPages = Math.max(list?.totalPages ?? 1, 1);
  const totalCount = list?.totalCount ?? 0;
  const firstRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastRow = Math.min(page * pageSize, totalCount);
  const columnCount = 10 + (canSeePrices ? 1 : 0) + (canManage ? 1 : 0);
  const isRefreshing = listQuery.isFetching && listQuery.isPlaceholderData;

  return (
    <AdminLayout title="Propostas">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Propostas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filtros ficam no endereço da página: copie o link para compartilhar esta visão.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg border border-input px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Exportar Excel
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => navigate("/propostas")}
              className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
            >
              Nova Proposta
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <ProposalFiltersBar
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
          fields={LIST_FIELDS}
          isFiltered={isFiltered}
          actions={
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch
                checked={filters.includeSuperseded}
                onCheckedChange={(checked) => setFilters({ includeSuperseded: checked })}
              />
              Mostrar revisões substituídas
            </label>
          }
        />

        {(errorMessage || listQuery.error) && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage ||
              (listQuery.error instanceof Error
                ? listQuery.error.message
                : "Não foi possível carregar propostas.")}
          </p>
        )}

        {list ? (
          <TotalsStrip totals={list.totals} canSeePrices={canSeePrices} money={money} />
        ) : listQuery.isLoading ? (
          <Skeleton className="h-[62px] w-full rounded-xl" />
        ) : null}

        <div className="rounded-xl border border-border bg-card">
          <div className={cn("overflow-x-auto transition-opacity", isRefreshing && "opacity-60")}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <SortHeader label="Código" sortKey="code" sort={effectiveSort} onSort={setSort} />
                  <SortHeader label="Cliente" sortKey="client" sort={effectiveSort} onSort={setSort} />
                  <th className="px-4 py-3">Responsável</th>
                  <SortHeader label="Emissão" sortKey="createdAt" sort={effectiveSort} onSort={setSort} />
                  <SortHeader label="Status" sortKey="status" sort={effectiveSort} onSort={setSort} />
                  <th className="px-4 py-3">Etapa</th>
                  <SortHeader
                    label="Equip. / Amostras"
                    sortKey="quantity"
                    sort={effectiveSort}
                    onSort={setSort}
                    align="right"
                  />
                  <SortHeader label="Entrega prevista" sortKey="delivery" sort={effectiveSort} onSort={setSort} />
                  <th className="px-4 py-3 text-right">Idade</th>
                  {/* Para quem vê valores, horas cedem espaço ao Valor em telas médias. */}
                  <th className={cn("whitespace-nowrap px-4 py-3 text-right", canSeePrices && "hidden min-[1800px]:table-cell")}>
                    Horas eng. / téc.
                  </th>
                  {canSeePrices && (
                    <SortHeader label="Valor" sortKey="value" sort={effectiveSort} onSort={setSort} align="right" />
                  )}
                  {canManage && <th className="px-4 py-3" aria-label="Ações" />}
                </tr>
              </thead>
              <tbody>
                {listQuery.isLoading &&
                  Array.from({ length: 6 }, (_, index) => (
                    <tr key={index} className="border-b border-border last:border-0">
                      <td className="px-4 py-3" colSpan={columnCount}>
                        <Skeleton className="h-8 w-full" />
                      </td>
                    </tr>
                  ))}

                {!listQuery.isLoading && items.length === 0 && (
                  <tr>
                    <td className="p-6" colSpan={columnCount}>
                      <EmptyState
                        icon={FileSearch}
                        title="Nenhuma proposta encontrada"
                        description={
                          isFiltered
                            ? "Ajuste ou limpe os filtros para ver mais resultados."
                            : "As propostas emitidas aparecerão aqui."
                        }
                      />
                    </td>
                  </tr>
                )}

                {items.map((item) => {
                  const clientName = item.clientTradeName || item.clientName || "Cliente";
                  const overdue = isOverdue(item);
                  const approved = Number(item.status) === 2;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/admin/propostas/${item.id}`)}
                      className={cn(
                        "cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-accent/30",
                        !item.isCurrentRevision && "opacity-60",
                      )}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold">
                        <Link
                          to={`/admin/propostas/${item.id}`}
                          onClick={(event) => event.stopPropagation()}
                          className="underline-offset-2 hover:underline"
                        >
                          {item.displayCode || item.code}
                        </Link>
                        {item.hasNatelSeal && (
                          <NatelBadge classification={item.natelClassification} compact className="ml-2 font-sans" />
                        )}
                        {!item.isCurrentRevision && (
                          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 font-sans text-[10px] font-semibold text-slate-600">
                            Substituída
                          </span>
                        )}
                        {item.editingByUserName && (
                          <span
                            title={`${item.editingByUserName} está editando`}
                            className="ml-2 inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 font-sans text-[10px] font-semibold text-sky-800"
                          >
                            <Lock className="h-3 w-3" />
                            {item.editingByUserName.split(" ")[0]}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[240px] px-4 py-3">
                        <p className="truncate font-medium" title={item.clientName}>
                          {clientName}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {[item.clientCnpj, item.clientCity && `${item.clientCity}/${item.clientState}`]
                            .filter(Boolean)
                            .join(" · ") || "-"}
                        </p>
                        {item.certificationBodyName && (
                          <p className="truncate text-[11px] text-muted-foreground" title="Organismo certificador">
                            via {item.certificationBodyName}
                          </p>
                        )}
                        <DeliverableChips deliverables={item.deliverables} className="mt-1" />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.userName || "-"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(item.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getProposalStatusClass(
                            item.status,
                          )}`}
                        >
                          {getProposalStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {getProposalStageLabel(item.stage)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {formatNumber(item.totalEquipmentQuantity)} / {formatNumber(item.totalSampleQuantity)}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3",
                          overdue ? "font-semibold text-red-600" : "text-muted-foreground",
                        )}
                        title={overdue ? "Entrega prevista vencida" : undefined}
                      >
                        {approved && item.expectedDeliveryAt ? formatDate(item.expectedDeliveryAt) : "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {item.ageDays} {item.ageDays === 1 ? "dia" : "dias"}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3 text-right tabular-nums text-muted-foreground",
                          canSeePrices && "hidden min-[1800px]:table-cell",
                        )}
                      >
                        {formatHours(item.engineerHours)} / {formatHours(item.technicianHours)}
                      </td>
                      {canSeePrices && (
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                          {hasDiscount(item) && (
                            <span
                              className="block text-[10px] font-normal text-muted-foreground line-through"
                              title="Valor antes do desconto"
                            >
                              {money(item.totalPrice)}
                            </span>
                          )}
                          {money(proposalValue(item)) ?? ""}
                        </td>
                      )}
                      {canManage && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleDelete(item);
                            }}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Excluir proposta"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
            <div className="flex items-center gap-3 text-muted-foreground">
              <span className="tabular-nums">
                {totalCount === 0
                  ? "Nenhum resultado"
                  : `${formatNumber(firstRow)}–${formatNumber(lastRow)} de ${formatNumber(totalCount)}`}
              </span>
              <span className="hidden h-4 w-px bg-border sm:block" />
              <label className="flex items-center gap-2">
                <span className="text-xs">Por página</span>
                <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
                  <SelectTrigger className="h-8 w-[72px] rounded-lg text-xs" aria-label="Itens por página">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((option) => (
                      <SelectItem key={option} value={String(option)}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs tabular-nums text-muted-foreground">
                Página <span className="font-semibold text-foreground">{Math.min(page, totalPages)}</span> de{" "}
                {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Próxima página"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

const PropostaAdmin = () => {
  const { id } = useParams();

  if (id) {
    return (
      <ProposalDetailView key={id} proposalId={id} basePath="/admin/propostas" backTo="/admin/propostas" />
    );
  }

  return <PropostaList />;
};

export default PropostaAdmin;
