import { useCallback, useEffect, useState } from "react";
import { areDraftsEqual, type OverrideDraft } from "@/lib/proposal-document";

export interface DocumentTextsEdit {
  language: number;
  draft: OverrideDraft;
}

/**
 * Rascunho dos textos e cláusulas do documento na criação ou revisão da proposta.
 * Enquanto a pessoa não mexe, vale `initial` (o modelo, ou o ajuste que a revisão herda). O rascunho editado
 * pertence a um idioma: se o idioma da proposta mudar, ele deixa de valer e volta o ponto de partida do novo idioma.
 */
export const useDocumentTextsDraft = (language: number, initial: OverrideDraft | undefined) => {
  const [edit, setEdit] = useState<DocumentTextsEdit | null>(null);
  const active = edit && edit.language === language ? edit.draft : null;

  // Trocou o idioma: o rascunho do idioma anterior é descartado de vez (não volta se a pessoa voltar ao idioma).
  useEffect(() => {
    setEdit((current) => (current && current.language !== language ? null : current));
  }, [language]);

  const setDraft = useCallback((draft: OverrideDraft) => setEdit({ language, draft }), [language]);
  const reset = useCallback(() => setEdit(null), []);

  return {
    draft: active ?? initial,
    /** A pessoa alterou em relação ao ponto de partida deste idioma. */
    dirty: !!active && !!initial && !areDraftsEqual(active, initial),
    setDraft,
    reset,
    edit,
    restore: setEdit,
  };
};
