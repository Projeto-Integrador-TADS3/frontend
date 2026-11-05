import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GitBranchPlus, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ProposalItemsBuilder from "@/components/ProposalItemsBuilder";
import {
  createProposalRevision,
  getClient,
  getEquipments,
  getServices,
  ProposalDto,
} from "@/lib/catalog";
import {
  DraftProposalItem,
  draftItemsFromProposal,
  draftItemsToPayload,
  validateDraftItems,
} from "@/lib/proposal-draft";
import { queryKeys } from "@/lib/query-keys";

interface ProposalRevisionDialogProps {
  proposal: ProposalDto;
  onCreated: (revision: ProposalDto) => void;
}

const ProposalRevisionDialog = ({ proposal, onCreated }: ProposalRevisionDialogProps) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<DraftProposalItem[]>([]);
  const [contactId, setContactId] = useState("");
  const [notes, setNotes] = useState("");
  const [revisionReason, setRevisionReason] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const equipmentsQuery = useQuery({
    queryKey: queryKeys.catalog.equipments,
    queryFn: () => getEquipments({ includeInactive: true }),
    enabled: open,
  });
  const servicesQuery = useQuery({
    queryKey: queryKeys.catalog.services,
    queryFn: () => getServices(),
    enabled: open,
  });
  const clientQuery = useQuery({
    queryKey: ["client", proposal.clientId],
    queryFn: () => getClient(proposal.clientId),
    enabled: open,
  });

  // Prefill only when opening, so background refetches don't wipe what the user typed.
  const handleOpenChange = (next: boolean) => {
    if (next) {
      setItems(draftItemsFromProposal(proposal));
      setContactId(proposal.client?.contact?.id ?? "");
      setNotes(proposal.notes ?? "");
      setRevisionReason("");
      setErrorMessage("");
    }
    setOpen(next);
  };

  const mutation = useMutation({
    mutationFn: () =>
      createProposalRevision(proposal.id, {
        clientId: proposal.clientId,
        contactId: contactId || undefined,
        notes: notes.trim() || undefined,
        revisionReason: revisionReason.trim(),
        items: draftItemsToPayload(items),
      }),
    onSuccess: (revision) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRevisionsRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.clientOverview(proposal.clientId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      setOpen(false);
      onCreated(revision);
    },
    onError: (error) =>
      setErrorMessage(
        error instanceof Error ? error.message : "Não foi possível criar a revisão.",
      ),
  });

  const handleSubmit = () => {
    setErrorMessage("");
    if (!revisionReason.trim()) {
      setErrorMessage("Informe o motivo da revisão.");
      return;
    }
    const validation = validateDraftItems(items);
    if (validation) {
      setErrorMessage(validation);
      return;
    }
    mutation.mutate();
  };

  const isLoading = equipmentsQuery.isLoading || servicesQuery.isLoading;
  const contacts = clientQuery.data?.contacts ?? [];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
        >
          <GitBranchPlus className="h-4 w-4" />
          Nova revisão
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova revisão de {proposal.displayCode || proposal.code}</DialogTitle>
          <DialogDescription>
            A revisão atual será congelada e marcada como substituída. A nova revisão nasce
            Emitida / Em análise.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Motivo da revisão</label>
            <textarea
              rows={2}
              value={revisionReason}
              onChange={(event) => setRevisionReason(event.target.value)}
              placeholder="Ex.: cliente pediu inclusão de mais 20 equipamentos"
              className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Contato</label>
              <select
                value={contactId}
                onChange={(event) => setContactId(event.target.value)}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              >
                <option value="">Contato principal (padrão)</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                    {contact.role ? ` - ${contact.role}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Observações</label>
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
              />
            </div>
          </div>

          {isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Carregando catálogo...</p>
          ) : (
            <ProposalItemsBuilder
              items={items}
              onChange={setItems}
              equipments={equipmentsQuery.data ?? []}
              services={servicesQuery.data ?? []}
              disabled={mutation.isPending}
            />
          )}

          {errorMessage && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {errorMessage}
            </p>
          )}
        </div>

        <DialogFooter className="mt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={mutation.isPending || isLoading}
            onClick={handleSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            {mutation.isPending ? "Criando revisão..." : "Criar revisão"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProposalRevisionDialog;
