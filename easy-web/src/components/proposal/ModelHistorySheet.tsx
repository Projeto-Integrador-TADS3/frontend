import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, RotateCcw } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatDateTime, getProposalDocumentVersions } from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";
import { summarizeModelChange } from "@/lib/proposal-document-history";

const VISIBLE_CHANGES = 6;

/** Lista de mudanças de uma versão; versões com muitas mudanças mostram as primeiras e abrem o resto sob demanda. */
const ChangeList = ({ changes }: { changes: string[] }) => {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? changes : changes.slice(0, VISIBLE_CHANGES);
  const hidden = changes.length - shown.length;
  return (
    <>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
        {shown.map((change) => (
          <li key={change}>{change}</li>
        ))}
      </ul>
      {changes.length > VISIBLE_CHANGES && (
        <button type="button" onClick={() => setExpanded(!expanded)} className="mt-1.5 text-xs font-medium text-muted-foreground underline hover:text-foreground">
          {expanded ? "mostrar menos" : `ver mais ${hidden} mudanças`}
        </button>
      )}
    </>
  );
};

interface ModelHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Versão que está salva hoje (a mais recente). */
  currentVersion: number | null;
  /** Bloqueia restaurar enquanto há alterações não salvas na tela. */
  hasUnsavedChanges: boolean;
  restoring: boolean;
  onRestore: (version: number) => void;
}

/** Histórico do modelo: quem mudou o quê e quando, com opção de restaurar uma versão anterior como versão nova. */
const ModelHistorySheet = ({ open, onOpenChange, currentVersion, hasUnsavedChanges, restoring, onRestore }: ModelHistorySheetProps) => {
  const versionsQuery = useQuery({
    queryKey: queryKeys.proposalDocumentVersions(currentVersion),
    queryFn: getProposalDocumentVersions,
    enabled: open,
  });

  // Cada versão é comparada com a anterior para dizer o que mudou.
  const entries = useMemo(() => {
    const versions = versionsQuery.data ?? [];
    return versions.map((entry, index) => ({
      entry,
      changes: summarizeModelChange(versions[index + 1]?.snapshot ?? null, entry.snapshot),
    }));
  }, [versionsQuery.data]);

  const confirmRestore = (version: number) => {
    if (
      window.confirm(
        `Restaurar a versão ${version}? O conteúdo dela vira uma versão nova do modelo (o histórico não é apagado). A logo e as imagens dos selos (Anatel e Inmetro) atuais são mantidas. Propostas que já têm o texto congelado não mudam.`,
      )
    ) {
      onRestore(version);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Histórico do modelo
          </SheetTitle>
          <SheetDescription>
            Cada vez que o modelo é salvo, nasce uma versão. Veja quem alterou e o que mudou, e volte a uma versão anterior se precisar.
          </SheetDescription>
        </SheetHeader>

        {hasUnsavedChanges && (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Há alterações não salvas na tela. Salve ou descarte antes de restaurar uma versão.
          </p>
        )}
        {versionsQuery.isLoading && <p className="mt-6 text-sm text-muted-foreground">Carregando histórico...</p>}
        {versionsQuery.error && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {versionsQuery.error instanceof Error ? versionsQuery.error.message : "Não foi possível carregar o histórico."}
          </p>
        )}
        {versionsQuery.data && entries.length === 0 && (
          <p className="mt-6 text-sm text-muted-foreground">Ainda não há versões salvas.</p>
        )}

        <ol className="mt-6 space-y-4" data-testid="model-history">
          {entries.map(({ entry, changes }) => {
            const isCurrent = entry.version === currentVersion;
            return (
              <li key={entry.version} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-foreground px-2.5 py-0.5 text-xs font-bold text-background">v{entry.version}</span>
                    {isCurrent && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">Atual</span>}
                  </div>
                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={hasUnsavedChanges || restoring}
                      onClick={() => confirmRestore(entry.version)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-input px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restaurar
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDateTime(entry.changedAt)} · {entry.changedByUserName}
                </p>
                <ChangeList changes={changes} />
              </li>
            );
          })}
        </ol>
      </SheetContent>
    </Sheet>
  );
};

export default ModelHistorySheet;
