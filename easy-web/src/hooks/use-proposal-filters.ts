import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { DEFAULT_PROPOSAL_SORT, type ProposalSort } from "@/lib/catalog";
import {
  emptyFilterState,
  FILTER_PARAM_KEYS,
  hasActiveFilters,
  isProposalSort,
  parseFilterState,
  toApiFilters,
  writeFilterState,
  type FilterField,
  type PeriodPreset,
  type ProposalFilterState,
} from "@/lib/proposal-filters";

export const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 25;

interface UseProposalFiltersOptions {
  /** Period used when the URL has none (list: "all"; dashboards: "last-12-months"). */
  defaultPeriod: PeriodPreset;
  /** Filters this screen exposes; anything else in the URL is ignored for the API call. */
  fields: FilterField[];
}

export interface SetFiltersOptions {
  /** Replace the history entry (used for typing in the search box). */
  replace?: boolean;
}

/**
 * Filters kept in the URL query string (works with HashRouter's `useSearchParams`),
 * so dashboard links are shareable and drill-downs open pre-filtered lists.
 * Changing a filter resets `page`; unrelated params (e.g. `view`, `sort`) are kept.
 */
export const useProposalFilters = ({ defaultPeriod, fields }: UseProposalFiltersOptions) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const fieldsKey = fields.join(",");

  const filters = useMemo(
    () => parseFilterState(searchParams, defaultPeriod),
    [searchParams, defaultPeriod],
  );

  const apiFilters = useMemo(
    () => toApiFilters(filters, fieldsKey.split(",") as FilterField[]),
    [filters, fieldsKey],
  );

  const isFiltered = useMemo(
    () => hasActiveFilters(filters, fieldsKey.split(",") as FilterField[], defaultPeriod),
    [filters, fieldsKey, defaultPeriod],
  );

  const setFilters = useCallback(
    (patch: Partial<ProposalFilterState>, options: SetFiltersOptions = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          const current = parseFilterState(previous, defaultPeriod);
          writeFilterState(next, { ...current, ...patch }, defaultPeriod);
          next.delete("page");
          return next;
        },
        { replace: options.replace },
      );
    },
    [setSearchParams, defaultPeriod],
  );

  const resetFilters = useCallback(() => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      FILTER_PARAM_KEYS.forEach((key) => next.delete(key));
      next.delete("page");
      return next;
    });
  }, [setSearchParams]);

  return {
    filters,
    apiFilters,
    isFiltered,
    setFilters,
    resetFilters,
    defaultState: emptyFilterState(defaultPeriod),
  };
};

/** `sort`, `page` and `pageSize` of the proposals list, also kept in the URL. */
export const useProposalListParams = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawSort = searchParams.get("sort");
  const sort: ProposalSort = isProposalSort(rawSort) ? rawSort : DEFAULT_PROPOSAL_SORT;
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const rawPageSize = Number.parseInt(searchParams.get("pageSize") ?? "", 10);
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(rawPageSize)
    ? rawPageSize
    : DEFAULT_PAGE_SIZE;

  const update = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        mutate(next);
        return next;
      });
    },
    [setSearchParams],
  );

  const setSort = useCallback(
    (value: ProposalSort) =>
      update((params) => {
        if (value === DEFAULT_PROPOSAL_SORT) params.delete("sort");
        else params.set("sort", value);
        params.delete("page");
      }),
    [update],
  );

  const setPage = useCallback(
    (value: number) =>
      update((params) => {
        if (value <= 1) params.delete("page");
        else params.set("page", String(value));
      }),
    [update],
  );

  const setPageSize = useCallback(
    (value: number) =>
      update((params) => {
        if (value === DEFAULT_PAGE_SIZE) params.delete("pageSize");
        else params.set("pageSize", String(value));
        params.delete("page");
      }),
    [update],
  );

  return { sort, page, pageSize, setSort, setPage, setPageSize };
};
