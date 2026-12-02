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
  proposalDocument: (id: string) => ["proposal-document", id] as const,
  /** Raiz: invalidar também atualiza o documento de todas as propostas abertas. */
  proposalDocumentRoot: ["proposal-document"] as const,
  publicProposalDocument: (token: string) => ["public-proposal-document", token] as const,
  /** Modelo atual da empresa, lido pelo Comercial ao ajustar os textos de uma proposta. */
  proposalDocumentModel: ["proposal-document-model"] as const,
  proposalDocumentSettings: ["proposal-document-settings"] as const,
  proposalDocumentVersions: (currentVersion: number | null) => ["proposal-document-settings", "versions", currentVersion] as const,
  clients: ["clients"] as const,
  client: (id: string) => ["client", id] as const,
  users: ["users"] as const,
  clientOverview: (id: string) => ["client-overview", id] as const,
  clientOverviewRoot: ["client-overview"] as const,
  /** Última proposta do cliente, para repetir laboratório/organismo/entrega/pagamento. */
  clientLastProposal: (clientId: string) => ["client-last-proposal", clientId] as const,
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
    /** Só ativos. Invalidar esta chave também atualiza a lista com inativos. */
    laboratories: ["catalog", "laboratories"] as const,
    laboratoriesAll: ["catalog", "laboratories", "all"] as const,
    certificationBodies: ["catalog", "certification-bodies"] as const,
    certificationBodiesAll: ["catalog", "certification-bodies", "all"] as const,
    natelPreview: (serviceIds: string[]) => ["catalog", "natel-preview", [...serviceIds].sort()] as const,
  },
};

/** Fallback polling for proposal / client screens when the realtime hub is unavailable. */
export const LIVE_REFETCH_INTERVAL = 30_000;
