import {
  DELIVERABLE_TYPE,
  PROPOSAL_LANGUAGE,
  type DocumentClauseDto,
  type DocumentOverrideClauseDto,
  type DocumentTextSetDto,
  type ProposalDocumentDto,
  type ProposalDocumentOverridePayload,
  type ProposalDocumentOverrideDto,
  type ProposalDocumentTemplateDto,
  type ProposalDocumentVersionSnapshot,
} from "@/lib/catalog";
import { CLAUSE_TEXT_LIMIT, CLAUSE_TITLE_LIMIT, TEXT_LIMIT } from "@/lib/document-limits";
import { docLang, formatDocDate } from "@/lib/proposal-document-labels";

// ---- Campos entre chaves dos textos-base ---------------------------------------

export const TOKEN_HELP: Record<string, string> = {
  cliente: "Nome fantasia (ou razão social) do cliente",
  contato: "Nome do contato do cliente",
  codigo: "Código da proposta com a revisão",
  data: "Data de emissão",
  validade: "Data limite de validade",
  validade_dias: "Dias de validade",
  emissor: "Nome da sua empresa",
  responsavel: "Responsável comercial da proposta",
};

const TOKEN_PATTERN = /\{([^{}]*)\}/g;

/** Campos que o texto usa e não existem. Vazio quando está tudo certo. */
export const findUnknownTokens = (text: string, allowed: readonly string[]): string[] => {
  const unknown = new Set<string>();
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const key = match[1].trim();
    if (!allowed.includes(key)) unknown.add(key);
  }
  return [...unknown];
};

export const buildTokenValues = (doc: ProposalDocumentDto): Record<string, string> => {
  const lang = docLang(doc.proposal.language);
  const client = doc.proposal.client;
  const clientName = client.tradeName || client.name;
  return {
    cliente: clientName,
    contato: client.contact?.name || clientName,
    codigo: doc.proposal.displayCode,
    data: formatDocDate(doc.proposal.createdAt, lang),
    validade: formatDocDate(doc.validUntil, lang),
    validade_dias: String(doc.template.validityDays),
    emissor: doc.template.tradeName || doc.template.legalName,
    responsavel: doc.proposal.issuedBy,
  };
};

/** Troca {campo} pelo valor. Campo desconhecido fica como está, para ser notado. */
export const applyTokens = (text: string, values: Record<string, string>) =>
  text.replace(TOKEN_PATTERN, (match, key: string) => {
    const name = key.trim();
    return Object.prototype.hasOwnProperty.call(values, name) ? values[name] : match;
  });

export const splitParagraphs = (text: string): string[] =>
  text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

// ---- Escopo do equipamento (vem do editor como HTML) -----------------------------

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

/**
 * Converte o HTML do escopo em linhas de texto puro. O documento é público (link do cliente),
 * então nada de HTML do editor é injetado na página: só texto.
 */
export const htmlToLines = (html: string | null | undefined): string[] => {
  if (!html) return [];
  return html
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "\n• ")
    .replace(/<\/\s*(p|div|li|h[1-6]|ul|ol|tr)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/g, (entity) => ENTITIES[entity] ?? entity)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
};

// ---- Entregáveis, selos e aviso da homologação Anatel -----------------------------------------

export interface DeliverablesView {
  included: number[];
  /** Selo ou certificado Anatel está na proposta: o documento mostra o aviso da homologação Anatel. */
  hasAnatel: boolean;
  /** Há outros entregáveis e nada de Anatel: o documento diz que a Anatel não está incluída. */
  anatelExcluded: boolean;
  /** O Selo Inmetro (5) está na proposta. É independente da Anatel e nunca aciona o aviso da homologação Anatel. */
  hasInmetro: boolean;
  /** Há outros entregáveis e nada de Selo Inmetro: o documento diz que o selo do Inmetro não está incluído. */
  inmetroExcluded: boolean;
}

export interface SealDisplay {
  /** Imagem do selo Anatel (data URL) a mostrar ao lado do entregável; vazio quando não há o que mostrar. */
  image: string;
  /** Imagem do selo Inmetro (data URL) a mostrar ao lado do entregável; vazio quando não há o que mostrar. */
  inmetroImage: string;
  /**
   * "Só a imagem" vale para a linha do Selo Anatel (sai sem o texto) e esconde o aviso da homologação Anatel.
   * Só é verdadeiro quando a imagem do selo Anatel está sendo mostrada.
   */
  imageOnly: boolean;
  /** "Só a imagem" vale para a linha do Selo Inmetro (sai sem o texto). Só é verdadeiro com a imagem do Inmetro sendo mostrada. */
  inmetroImageOnly: boolean;
}

/**
 * Cada imagem só aparece quando a proposta inclui o seu entregável (Selo Anatel 3, Selo Inmetro 5) e o modelo tem
 * a imagem. A opção "só a imagem" é compartilhada, mas age por selo: sem a imagem daquele selo ela é ignorada e a
 * linha sai como sempre. O aviso da homologação Anatel só some junto com a imagem do selo Anatel (nunca por causa do Inmetro).
 */
export const resolveSealDisplay = (
  template: Partial<Pick<ProposalDocumentTemplateDto, "sealDataUrl" | "inmetroSealDataUrl" | "sealImageOnly">>,
  included: number[],
): SealDisplay => {
  const image = included.includes(DELIVERABLE_TYPE.SeloAnatel) ? template.sealDataUrl || "" : "";
  const inmetroImage = included.includes(DELIVERABLE_TYPE.SeloInmetro) ? template.inmetroSealDataUrl || "" : "";
  const imageOnly = !!template.sealImageOnly;
  return { image, inmetroImage, imageOnly: image !== "" && imageOnly, inmetroImageOnly: inmetroImage !== "" && imageOnly };
};

export const buildDeliverablesView = (deliverables: number[] | null | undefined): DeliverablesView => {
  const included = [...new Set((deliverables ?? []).map(Number))].sort((a, b) => a - b);
  const hasAnatel = included.includes(DELIVERABLE_TYPE.SeloAnatel) || included.includes(DELIVERABLE_TYPE.CertificadoAnatel);
  const hasInmetro = included.includes(DELIVERABLE_TYPE.SeloInmetro);
  return {
    included,
    hasAnatel,
    anatelExcluded: included.length > 0 && !hasAnatel,
    hasInmetro,
    inmetroExcluded: included.length > 0 && !hasInmetro,
  };
};

// ---- Conteúdo final: modelo congelado + ajustes do comercial -------------------------

export interface ResolvedClause {
  id: string;
  title: string;
  text: string;
  /** Criada só para esta proposta. */
  isCustom: boolean;
  /** Veio do modelo, mas o comercial mudou título ou texto. */
  isEdited: boolean;
}

export interface ResolvedContent {
  intro: string;
  anatelNotice: string;
  closing: string;
  clauses: ResolvedClause[];
  hasOverride: boolean;
}

/** Cláusulas como ficam por padrão numa proposta: as do modelo, ligadas ou não conforme o padrão de cada uma. */
export const defaultOverrideClauses = (clauses: DocumentClauseDto[]): DocumentOverrideClauseDto[] =>
  clauses.map((c) => ({ id: c.id, title: c.title, text: c.text, enabled: c.isEnabledByDefault, isCustom: false }));

export const isClauseEdited = (clause: DocumentOverrideClauseDto, template: DocumentClauseDto[]) => {
  const original = template.find((c) => c.id === clause.id);
  return !!original && (original.title.trim() !== clause.title.trim() || original.text.trim() !== clause.text.trim());
};

export const resolveDocumentContent = (
  template: ProposalDocumentTemplateDto,
  override: ProposalDocumentOverrideDto | null | undefined,
): ResolvedContent => {
  const base = template.texts;
  const clauses = (override?.clauses ?? defaultOverrideClauses(base.clauses ?? [])).filter((c) => c.enabled);
  return {
    intro: override?.intro ?? base.intro,
    anatelNotice: override?.anatelNotice ?? base.anatelNotice,
    closing: override?.closing ?? base.closing,
    clauses: clauses.map((c) => ({
      id: c.id,
      title: c.title,
      text: c.text,
      isCustom: c.isCustom,
      isEdited: isClauseEdited(c, base.clauses ?? []),
    })),
    hasOverride: !!override,
  };
};

// ---- Rascunho de ajuste por proposta (editor do comercial) ---------------------------

export interface OverrideDraft {
  intro: string;
  anatelNotice: string;
  closing: string;
  clauses: DocumentOverrideClauseDto[];
}

/** Textos do modelo no idioma da proposta (1 = português, 2 = inglês). */
export const textsForLanguage = (
  texts: { pt: DocumentTextSetDto; en: DocumentTextSetDto },
  language: number,
): DocumentTextSetDto => (language === PROPOSAL_LANGUAGE.Ingles ? texts.en : texts.pt);

type OverrideLike = Pick<ProposalDocumentOverrideDto, "intro" | "anatelNotice" | "closing" | "clauses">;

/** Ponto de partida do editor: o que a proposta imprime com estes textos-base (ajuste, se houver; senão o modelo). */
export const draftFromTexts = (texts: DocumentTextSetDto, override?: OverrideLike | null): OverrideDraft => ({
  intro: override?.intro ?? texts.intro,
  anatelNotice: override?.anatelNotice ?? texts.anatelNotice,
  closing: override?.closing ?? texts.closing,
  clauses: (override?.clauses ?? defaultOverrideClauses(texts.clauses ?? [])).map((c) => ({ ...c })),
});

/** Ponto de partida do editor: o que a proposta imprime hoje (ajuste, se houver; senão o modelo). */
export const draftFromDocument = (doc: Pick<ProposalDocumentDto, "template" | "override">): OverrideDraft =>
  draftFromTexts(doc.template.texts, doc.override);

/** O que vai para a API: texto igual ao do modelo vira nulo (continua valendo o modelo). A API também normaliza. */
export const draftToPayload = (draft: OverrideDraft, template: { texts: DocumentTextSetDto }) => {
  const same = (value: string, baseline: string) => value.trim() === baseline.trim();
  return {
    intro: same(draft.intro, template.texts.intro) ? null : draft.intro,
    anatelNotice: same(draft.anatelNotice, template.texts.anatelNotice) ? null : draft.anatelNotice,
    closing: same(draft.closing, template.texts.closing) ? null : draft.closing,
    clauses: draft.clauses,
  };
};

/** Mesmo conteúdo, no formato do documento, para a prévia ao vivo enquanto o comercial edita. */
export const draftToOverride = (draft: OverrideDraft, template: ProposalDocumentTemplateDto): ProposalDocumentOverrideDto => ({
  ...draftToPayload(draft, template),
  updatedAt: null,
  updatedByName: "",
});

const sameClause = (a: DocumentOverrideClauseDto, b: DocumentOverrideClauseDto) =>
  a.id === b.id && a.title === b.title && a.text === b.text && a.enabled === b.enabled && a.isCustom === b.isCustom;

/** Mesmo conteúdo, campo a campo (não depende da ordem das chaves dos objetos). */
export const areDraftsEqual = (a: OverrideDraft, b: OverrideDraft) =>
  a.intro === b.intro &&
  a.anatelNotice === b.anatelNotice &&
  a.closing === b.closing &&
  a.clauses.length === b.clauses.length &&
  a.clauses.every((clause, index) => sameClause(clause, b.clauses[index]));

export const isDraftDirty = (doc: Pick<ProposalDocumentDto, "template" | "override">, draft: OverrideDraft) =>
  !areDraftsEqual(draftFromDocument(doc), draft);

const sameText = (a: string, b: string) => a.replace(/\r\n/g, "\n").trim() === b.replace(/\r\n/g, "\n").trim();

/** O rascunho é exatamente o modelo? Mesma regra da API, que descarta o ajuste igual ao modelo. */
export const isDraftSameAsModel = (draft: OverrideDraft, texts: DocumentTextSetDto) => {
  const base = texts.clauses ?? [];
  return (
    sameText(draft.intro, texts.intro) &&
    sameText(draft.anatelNotice, texts.anatelNotice) &&
    sameText(draft.closing, texts.closing) &&
    draft.clauses.length === base.length &&
    draft.clauses.every(
      (clause, index) =>
        !clause.isCustom &&
        clause.id === base[index].id &&
        clause.enabled === base[index].isEnabledByDefault &&
        sameText(clause.title, base[index].title) &&
        sameText(clause.text, base[index].text),
    )
  );
};

/** Quantos ajustes o rascunho tem em relação ao modelo (textos, cláusulas ligadas, editadas, novas e a ordem). */
export const countDraftChanges = (draft: OverrideDraft, texts: DocumentTextSetDto) => {
  let changes = 0;
  if (!sameText(draft.intro, texts.intro)) changes++;
  if (!sameText(draft.anatelNotice, texts.anatelNotice)) changes++;
  if (!sameText(draft.closing, texts.closing)) changes++;

  const base = texts.clauses ?? [];
  const byId = new Map(base.map((clause) => [clause.id, clause]));
  for (const clause of draft.clauses) {
    const original = byId.get(clause.id);
    if (!original || clause.isCustom) {
      changes++;
    } else if (
      clause.enabled !== original.isEnabledByDefault ||
      !sameText(clause.title, original.title) ||
      !sameText(clause.text, original.text)
    ) {
      changes++;
    }
  }

  const draftOrder = draft.clauses.filter((clause) => byId.has(clause.id) && !clause.isCustom).map((clause) => clause.id);
  const modelOrder = base.map((clause) => clause.id).filter((id) => draftOrder.includes(id));
  if (draftOrder.some((id, index) => id !== modelOrder[index])) changes++;
  return changes;
};

/** Etiqueta do status da seção de textos: "Padrão do modelo" ou "N ajustes". */
export const describeDraftChanges = (changes: number) =>
  changes === 0 ? "Padrão do modelo" : `${changes} ${changes === 1 ? "ajuste" : "ajustes"}`;

/**
 * Valor de `documentOverride` para a criação ou revisão. `initial` é o que o formulário mostrava ao abrir
 * (o modelo na criação; o ajuste herdado da revisão atual na revisão). Igual ao inicial: não envia (undefined),
 * então a criação sai sem ajuste e a revisão herda. Voltou ao modelo: `{}` (a API zera o ajuste). Senão, o ajuste.
 */
export const draftToRequest = (
  draft: OverrideDraft,
  texts: DocumentTextSetDto,
  initial: OverrideDraft,
): ProposalDocumentOverridePayload | undefined => {
  if (areDraftsEqual(draft, initial)) return undefined;
  if (isDraftSameAsModel(draft, texts)) return {};
  return draftToPayload(draft, { texts });
};

/** Problemas que a API também recusaria, para avisar antes de salvar. */
export const listDraftIssues = (draft: OverrideDraft, allowedTokens: readonly string[]): string[] => {
  const issues: string[] = [];
  const check = (label: string, text: string) => {
    const unknown = findUnknownTokens(text, allowedTokens);
    if (unknown.length > 0) issues.push(`${label}: campo ${unknown.map((u) => `{${u}}`).join(", ")} não existe.`);
  };
  check("Abertura", draft.intro);
  check("Aviso Anatel", draft.anatelNotice);
  check("Fechamento", draft.closing);
  [draft.intro, draft.anatelNotice, draft.closing].forEach((text, index) => {
    if (text.length > TEXT_LIMIT) issues.push(`${["Abertura", "Aviso Anatel", "Fechamento"][index]} passa de ${TEXT_LIMIT} caracteres.`);
  });
  draft.clauses.forEach((clause, index) => {
    if (!clause.enabled) return;
    const label = `Cláusula ${index + 1}`;
    check(label, `${clause.title} ${clause.text}`);
    if (!clause.text.trim()) issues.push(`${label}: o texto é obrigatório.`);
    if (clause.text.length > CLAUSE_TEXT_LIMIT) issues.push(`${label}: o texto passa de ${CLAUSE_TEXT_LIMIT} caracteres.`);
    if (clause.title.length > CLAUSE_TITLE_LIMIT) issues.push(`${label}: o título passa de ${CLAUSE_TITLE_LIMIT} caracteres.`);
  });
  return issues;
};

/** Uma linha só para a assinatura: "Nome — Cargo · Registro". */
export const describeSignatory = (s: { title?: string; registration?: string }) =>
  [s.title, s.registration].filter((part) => part && part.trim()).join(" · ");
