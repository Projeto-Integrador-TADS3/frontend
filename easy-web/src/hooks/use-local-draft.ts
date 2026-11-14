import { useCallback, useEffect, useState } from "react";

// O navegador pode bloquear o storage (aba anônima, cookies bloqueados): sem rascunho, a tela funciona igual.
const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // sem storage: segue sem rascunho
  }
};

export const readLocalValue = read;
export const writeLocalValue = write;

interface UseLocalDraftOptions<T> {
  key: string;
  /** Valor atual do formulário. */
  value: T;
  /** Só salva quando há algo que valha guardar. */
  shouldSave: boolean;
  /** Descarta rascunhos com formato inesperado. */
  isValid: (value: unknown) => value is T;
  delayMs?: number;
}

export interface StoredDraft<T> {
  value: T;
  savedAt: string;
}

/**
 * Rascunho de formulário no navegador. Ao abrir, oferece o rascunho anterior (`pending`);
 * enquanto a pessoa não decide, nada é salvo para não sobrescrever o que ela tinha.
 */
export const useLocalDraft = <T,>({ key, value, shouldSave, isValid, delayMs = 400 }: UseLocalDraftOptions<T>) => {
  const [pending, setPending] = useState<StoredDraft<T> | null>(() => {
    const raw = read(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as StoredDraft<unknown>;
      return parsed && isValid(parsed.value) ? (parsed as StoredDraft<T>) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (pending || !shouldSave) return;
    const handle = window.setTimeout(() => {
      write(key, JSON.stringify({ value, savedAt: new Date().toISOString() } satisfies StoredDraft<T>));
    }, delayMs);
    return () => window.clearTimeout(handle);
  }, [pending, shouldSave, value, key, delayMs]);

  /** Aceita o rascunho anterior e devolve o valor dele. */
  const restore = useCallback(() => {
    const restored = pending?.value ?? null;
    setPending(null);
    return restored;
  }, [pending]);

  const discard = useCallback(() => {
    write(key, null);
    setPending(null);
  }, [key]);

  /** Depois de salvar de verdade. */
  const clear = useCallback(() => write(key, null), [key]);

  return { pending, restore, discard, clear };
};
