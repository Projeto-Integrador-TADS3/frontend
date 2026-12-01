import { useCallback, useEffect, useRef } from "react";

type TextField = HTMLInputElement | HTMLTextAreaElement;

/**
 * Insere um campo ({cliente}, {validade}...) onde o cursor estava no último campo de texto marcado com
 * `data-token-field` dentro do contêiner. Escreve pelo setter nativo e dispara `input`, para o React
 * tratar como digitação normal em qualquer campo, sem precisar de referências campo a campo.
 */
export const useTokenInsertion = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastField = useRef<TextField | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches?.("[data-token-field]")) lastField.current = target as TextField;
    };
    container.addEventListener("focusin", onFocus);
    return () => container.removeEventListener("focusin", onFocus);
  }, []);

  const insert = useCallback((token: string) => {
    const field = lastField.current;
    if (!field || !field.isConnected) return false;
    const text = `{${token}}`;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? field.value.length;
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    setter?.call(field, `${field.value.slice(0, start)}${text}${field.value.slice(end)}`);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
    field.setSelectionRange(start + text.length, start + text.length);
    return true;
  }, []);

  return { containerRef, insert };
};
