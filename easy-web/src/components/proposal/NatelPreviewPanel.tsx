import { useQuery } from "@tanstack/react-query";
import NatelBadge from "@/components/proposal/NatelBadge";
import { getNatelPreview, type NatelDto } from "@/lib/catalog";
import { getClassificationLabel } from "@/lib/natel";
import { queryKeys } from "@/lib/query-keys";

interface NatelPreviewPanelProps {
  /** Classificação já resolvida no cliente a partir dos serviços escolhidos. */
  classification: number | null;
  serviceIds: string[];
}

/** Modelo NATEL preenchido automaticamente conforme a classificação dos serviços escolhidos. */
const NatelPreviewPanel = ({ classification, serviceIds }: NatelPreviewPanelProps) => {
  const query = useQuery({
    queryKey: queryKeys.catalog.natelPreview(serviceIds),
    queryFn: () => getNatelPreview(serviceIds),
    enabled: classification !== null && serviceIds.length > 0,
    retry: false,
    staleTime: 60_000,
  });

  if (classification === null) return null;

  return <NatelTemplateCard natel={query.data} classification={classification} isLoading={query.isLoading} />;
};

interface NatelTemplateCardProps {
  natel?: NatelDto | null;
  classification: number | null;
  isLoading?: boolean;
}

export const NatelTemplateCard = ({ natel, classification, isLoading }: NatelTemplateCardProps) => {
  const resolved = natel?.classification ?? classification;
  if (resolved === null || resolved === undefined) return null;
  const template = natel?.template;

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <NatelBadge classification={resolved} />
        <p className="text-sm font-semibold text-emerald-900">
          Proposta com selo Anatel ({natel?.label || getClassificationLabel(resolved)}): incluído automaticamente nos entregáveis
        </p>
      </div>
      {isLoading && <p className="mt-2 text-xs text-emerald-800/80">Carregando modelo...</p>}
      {template && (
        <div className="mt-3 space-y-1">
          <p className="text-sm font-medium text-emerald-950">{template.title}</p>
          <p className="whitespace-pre-wrap text-sm text-emerald-900/90">{template.statement}</p>
        </div>
      )}
    </div>
  );
};

export default NatelPreviewPanel;
