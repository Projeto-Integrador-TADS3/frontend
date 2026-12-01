import IssueLines from "@/components/proposal/IssueLines";
import { toast } from "@/components/ui/sonner";
import { describeApiError, summarizeIssues } from "@/lib/proposal-form-feedback";

/** Mesmo id: uma nova tentativa substitui o aviso anterior em vez de empilhar. */
const ISSUES_TOAST_ID = "proposal-form-issues";
const ERROR_TOAST_ID = "proposal-form-error";
const DURATION = 9000;

/** Todas as pendências de uma tentativa de envio num só aviso (até 4 linhas e "+N"). */
export const showIssuesToast = (title: string, issues: string[]) => {
  const { shown, hidden } = summarizeIssues(issues);
  toast.error(title, {
    id: ISSUES_TOAST_ID,
    description: <IssueLines lines={shown} hidden={hidden} />,
    duration: DURATION,
  });
};

/** Erro devolvido pela API ao criar ou revisar: a mensagem e, se houver, as mensagens por campo. */
export const showApiErrorToast = (error: unknown, fallbackTitle: string) => {
  const { title, lines } = describeApiError(error, fallbackTitle);
  const { shown, hidden } = summarizeIssues(lines);
  toast.error(title, {
    id: ERROR_TOAST_ID,
    description: shown.length > 0 ? <IssueLines lines={shown} hidden={hidden} /> : undefined,
    duration: DURATION,
  });
};

export const showSuccessToast = (title: string, description?: string) => {
  toast.dismiss(ISSUES_TOAST_ID);
  toast.dismiss(ERROR_TOAST_ID);
  toast.success(title, { description });
};

/** Leva a tela até o campo (e foca nele, se aceitar foco). Não faz nada se o elemento não existir. */
export const focusField = (id: string | null | undefined) => {
  if (!id) return;
  try {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    element.focus?.({ preventScroll: true });
  } catch {
    // só conveniência: a pendência continua descrita no aviso
  }
};
