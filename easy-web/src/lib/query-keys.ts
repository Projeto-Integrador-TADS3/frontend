import type { ProposalFilters, ProposalListParams } from "@/lib/catalog";

export const queryKeys = {
  proposals: ["proposals"] as const,
  /** Nested under `proposals`, so invalidating `proposals` also refreshes every list page. */
  proposalList: (params: ProposalListParams) => ["proposals", "list", params] as const,
  proposalListRoot: ["proposals", "list"] as const,
  proposal: (id: string) => ["proposal", id] as const,
  proposalRoot: ["proposal"] as const,
  proposalRevisions: (id: string) => ["proposal-revisions", id] as const,
  proposalRevisionsRoot: ["proposal-revisions"] as const,
  clients: ["clients"] as const,
  users: ["users"] as const,
  clientOverview: (id: string) => ["client-overview", id] as const,
  clientOverviewRoot: ["client-overview"] as const,
  dashboard: ["dashboard"] as const,
  /** Nested under `dashboard`. */
  dashboardCommercial: (filters: ProposalFilters) => ["dashboard", "commercial", filters] as const,
  dashboardCommercialRoot: ["dashboard", "commercial"] as const,
  dashboardEngineering: (filters: ProposalFilters) => ["dashboard", "engineering", filters] as const,
  dashboardEngineeringRoot: ["dashboard", "engineering"] as const,
  versions: (entityName: string, entityId: string) => ["versions", entityName, entityId] as const,
  catalog: {
    equipments: ["catalog", "equipments"] as const,
    services: ["catalog", "services"] as const,
    manufacturers: ["catalog", "manufacturers"] as const,
    criticalAnalyses: ["catalog", "critical-analyses"] as const,
  },
};

/** Fallback polling for proposal / client screens when the realtime hub is unavailable. */
export const LIVE_REFETCH_INTERVAL = 30_000;
