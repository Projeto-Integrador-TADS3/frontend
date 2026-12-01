/**
 * Copia texto para a área de transferência.
 *
 * `navigator.clipboard` só existe em contexto seguro (HTTPS ou localhost). Em HTTP puro, como num servidor
 * acessado pelo IP, ele é indefinido e a cópia falhava em silêncio. Nesse caso cai no método antigo
 * (`execCommand("copy")` com um campo temporário), que funciona em qualquer endereço.
 * Devolve `false` se nenhum dos dois funcionar, para a tela orientar a copiar manualmente.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permissão negada ou documento sem foco: tenta o método antigo.
    }
  }
  return copyWithSelection(text);
};

const copyWithSelection = (text: string): boolean => {
  if (typeof document === "undefined") return false;

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  // Fora da tela, mas selecionável; não pode ser display:none, senão a seleção não funciona.
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-9999px";
  field.style.opacity = "0";
  // Dentro de um diálogo modal (Radix), só elementos do próprio diálogo recebem foco.
  const host = (document.activeElement?.closest("[role='dialog']") as HTMLElement | null) ?? document.body;
  host.appendChild(field);

  const previous = document.activeElement as HTMLElement | null;
  try {
    field.focus();
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    host.removeChild(field);
    previous?.focus?.();
  }
};
