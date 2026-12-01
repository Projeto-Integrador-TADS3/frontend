import { ApiError } from "@/lib/catalog";

/** Máximo de linhas de pendências no aviso; o resto vira "+N". */
export const MAX_TOAST_ISSUES = 4;

export const summarizeIssues = (issues: string[], max = MAX_TOAST_ISSUES) => ({
  shown: issues.slice(0, max),
  hidden: Math.max(0, issues.length - max),
});

/** Id do campo do formulário onde se corrige a pendência de solicitação, entrega ou pagamento; null se não dá para saber. */
export const detailsIssueTarget = (message: string): string | null => {
  const text = message.toLowerCase();
  if (text.includes("data da solicitação")) return "requestedAt";
  if (text.includes("laboratório")) return "laboratoryId";
  if (text.includes("organismo")) return "cbReference";
  if (text.includes("desconto")) return "discountValue";
  if (text.includes("parcelas")) return "installments";
  if (text.includes("condição de pagamento")) return "paymentNotes";
  return null;
};

/** Título e linhas do aviso de erro vindo da API: a mensagem e, em dados inválidos, as mensagens por campo. */
export const describeApiError = (error: unknown, fallbackTitle: string): { title: string; lines: string[] } => {
  if (error instanceof ApiError && error.fieldErrors.length > 0) {
    return { title: error.message || fallbackTitle, lines: error.fieldErrors };
  }
  const message = error instanceof Error ? error.message.trim() : "";
  return { title: fallbackTitle, lines: message ? [message] : [] };
};

/** Pendência do formulário e, se der para saber, o id do campo onde se corrige. */
export interface FormIssue {
  message: string;
  target?: string;
}

export const toIssues = (messages: string[], target: string | ((message: string) => string | null | undefined)): FormIssue[] =>
  messages.map((message) => ({ message, target: (typeof target === "function" ? target(message) : target) ?? undefined }));

/** Campo a focar numa tentativa de envio: o da primeira pendência que o identifica. */
export const firstIssueTarget = (issues: FormIssue[]): string | undefined => issues.find((issue) => issue.target)?.target;
