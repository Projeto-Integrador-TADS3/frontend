import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import {
  formatDateTime,
  getProposalEventLabel,
  getProposalRevisions,
  getProposalStageLabel,
  getProposalStatusClass,
  getProposalStatusLabel,
  ProposalEventDto,
  proposalValue,
} from "@/lib/catalog";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";

const formatRevision = (revision: number) => `Rev.${String(revision).padStart(2, "0")}`;

interface ProposalRevisionsPanelProps {
  proposalId: string;
  basePath: string;
}

export const ProposalRevisionsPanel = ({ proposalId, basePath }: ProposalRevisionsPanelProps) => {
  const { money } = useCanSeePrices();
  const revisionsQuery = useQuery({
    queryKey: queryKeys.proposalRevisions(proposalId),
    queryFn: () => getProposalRevisions(proposalId),
    refetchInterval: LIVE_REFETCH_INTERVAL,
  });

  const revisions = revisionsQuery.data ?? [];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="mb-4 font-heading text-base font-semibold">Revisões</h2>
      {revisionsQuery.isLoading && (
        <p className="text-sm text-muted-foreground">Carregando revisões...</p>
      )}
      {revisionsQuery.isError && (
        <p className="text-sm text-red-600">Não foi possível carregar as revisões.</p>
      )}
      <ul className="space-y-2">
        {revisions.map((revision) => {
          const isViewing = revision.id === proposalId;
          const price = money(proposalValue(revision));
          return (
            <li key={revision.id}>
              <Link
                to={`${basePath}/${revision.id}`}
                className={`block rounded-lg border px-3 py-2.5 transition-colors ${
                  isViewing
                    ? "border-foreground bg-accent/50"
                    : "border-border hover:border-muted-foreground/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{formatRevision(revision.revision)}</span>
                  {revision.isCurrentRevision ? (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                      Atual
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      Substituída
                    </Badge>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${getProposalStatusClass(
                      revision.status,
                    )}`}
                  >
                    {getProposalStatusLabel(revision.status)}
                  </span>
                  <span>{getProposalStageLabel(revision.stage)}</span>
                  {price && <span>· {price}</span>}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {formatDateTime(revision.createdAt)} · {revision.userName}
                </p>
                {revision.revisionReason && (
                  <p className="mt-1 line-clamp-2 text-xs">{revision.revisionReason}</p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export const ProposalTimeline = ({ events }: { events: ProposalEventDto[] }) => (
  <div className="rounded-xl border border-border bg-card p-6">
    <h2 className="mb-4 font-heading text-base font-semibold">Linha do tempo</h2>
    {events.length === 0 ? (
      <p className="text-sm text-muted-foreground">Nenhum evento registrado.</p>
    ) : (
      <ol className="relative space-y-4 border-l border-border pl-4">
        {events.map((event) => (
          <li key={event.id} className="relative">
            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-foreground" />
            <p className="text-sm font-medium">{getProposalEventLabel(event)}</p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(event.createdAt)}
              {event.userName ? ` · ${event.userName}` : ""}
            </p>
          </li>
        ))}
      </ol>
    )}
  </div>
);
