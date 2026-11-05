import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartLegend, ChartTooltipCard, EmptyState } from "@/components/dashboard/DashboardUI";
import { Skeleton } from "@/components/ui/skeleton";
import { getProposalList, type ProposalListParams } from "@/lib/catalog";
import { CHART_COLORS } from "@/lib/dashboard-metrics";
import { lastMonths, monthKey, parseMonthKey, proposalListHref } from "@/lib/proposal-filters";
import { LIVE_REFETCH_INTERVAL, queryKeys } from "@/lib/query-keys";

const MONTHS = 12;

/** Last 12 months of a client's proposals (current revisions), grouped by emission month. */
const ClientProposalsChart = ({ clientId }: { clientId: string }) => {
  const navigate = useNavigate();
  const params: ProposalListParams = {
    clientId,
    from: `${lastMonths(MONTHS)[0].key}-01`,
    pageSize: 200,
    sort: "-createdAt",
  };

  const query = useQuery({
    queryKey: queryKeys.proposalList(params),
    queryFn: () => getProposalList(params),
    refetchInterval: LIVE_REFETCH_INTERVAL,
  });

  const data = useMemo(() => {
    const months = lastMonths(MONTHS).map((month) => ({
      key: month.key,
      label: month.label,
      issued: 0,
      approved: 0,
      rejected: 0,
    }));
    const byKey = new Map(months.map((month) => [month.key, month]));
    (query.data?.items ?? []).forEach((item) => {
      const bucket = byKey.get(monthKey(new Date(item.createdAt)));
      if (!bucket) return;
      const status = Number(item.status);
      if (status === 2) bucket.approved += 1;
      else if (status === 3) bucket.rejected += 1;
      else bucket.issued += 1;
    });
    return months;
  }, [query.data]);

  const hasData = data.some((month) => month.issued + month.approved + month.rejected > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-semibold">Propostas por mês</h2>
          <p className="text-xs text-muted-foreground">Últimos 12 meses, por emissão · clique em um mês para filtrar</p>
        </div>
      </div>
      <ChartLegend
        items={[
          { label: "Em aberto", color: CHART_COLORS.issued },
          { label: "Aprovadas", color: CHART_COLORS.approved },
          { label: "Reprovadas", color: CHART_COLORS.rejected },
        ]}
      />
      <div className="mt-3 h-48">
        {query.isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : !hasData ? (
          <EmptyState title="Nenhuma proposta nos últimos 12 meses" className="h-full" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
              className="cursor-pointer"
              onClick={(state) => {
                const month = state?.activePayload?.[0]?.payload as { key: string } | undefined;
                const parsed = month ? parseMonthKey(month.key) : null;
                if (parsed) navigate(proposalListHref({ clientId, period: "month", ...parsed }));
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={CHART_COLORS.axis} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} width={28} stroke={CHART_COLORS.axis} />
              <Tooltip cursor={{ fill: "hsl(var(--accent))" }} content={<ChartTooltipCard />} />
              <Bar dataKey="issued" name="Em aberto" stackId="s" fill={CHART_COLORS.issued} maxBarSize={22} />
              <Bar dataKey="approved" name="Aprovadas" stackId="s" fill={CHART_COLORS.approved} maxBarSize={22} />
              <Bar dataKey="rejected" name="Reprovadas" stackId="s" fill={CHART_COLORS.rejected} radius={[3, 3, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default ClientProposalsChart;
