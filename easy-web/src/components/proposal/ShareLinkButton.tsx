import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Link2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { buildPublicProposalUrl, createProposalShareLink, formatDate } from "@/lib/catalog";

/**
 * Gera o link público (assinado, com validade) para o cliente ver a proposta e
 * aprovar/reprovar sem login. Só Comercial/Admin, na revisão atual e emitida.
 */
const ShareLinkButton = ({ proposalId }: { proposalId: string }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const linkMutation = useMutation({
    mutationFn: () => createProposalShareLink(proposalId),
  });

  const url = linkMutation.data ? buildPublicProposalUrl(linkMutation.data.token) : "";

  const handleOpen = () => {
    setOpen(true);
    setCopied(false);
    linkMutation.mutate();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
      >
        <Link2 className="h-4 w-4" />
        Link para o cliente
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Link para o cliente</DialogTitle>
            <DialogDescription>
              Envie este link ao cliente. Ele vê esta revisão da proposta e pode aprovar ou reprovar
              sem precisar de login. A composição interna de custos não aparece.
            </DialogDescription>
          </DialogHeader>

          {linkMutation.isPending && <p className="text-sm text-muted-foreground">Gerando link...</p>}

          {linkMutation.error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {linkMutation.error instanceof Error
                ? linkMutation.error.message
                : "Não foi possível gerar o link."}
            </p>
          )}

          {linkMutation.data && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  readOnly
                  value={url}
                  onFocus={(event) => event.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-muted px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Válido até {formatDate(linkMutation.data.expiresAt)}. Se a proposta for revisada,
                este link passa a mostrar que a revisão foi substituída e não aceita mais resposta.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ShareLinkButton;
