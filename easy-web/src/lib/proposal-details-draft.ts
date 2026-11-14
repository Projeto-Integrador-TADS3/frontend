import {
  DISCOUNT_TYPE,
  PAYMENT_METHOD,
  PROPOSAL_LANGUAGE,
  type ProposalDetailsPayload,
  type ProposalDto,
} from "@/lib/catalog";

/** Solicitação, entrega e condições comerciais da proposta, como o formulário guarda. */
export interface ProposalDetailsDraft {
  /** Responsável comercial; só Admin escolhe. Vazio = quem está logado. */
  userId: string;
  laboratoryId: string;
  /** yyyy-MM-dd. Vazio só em revisões de propostas antigas. */
  requestedAt: string;
  language: number;
  /** null = mesmo idioma da proposta. */
  resultLanguage: number | null;
  hasCertificationBody: boolean;
  certificationBodyId: string;
  certificationBodyContactName: string;
  certificationBodyContactEmail: string;
  certificationBodyContactPhone: string;
  certificationBodyReference: string;
  deliverables: number[];
  discountType: number;
  discountValue: string;
  paymentMethod: number;
  installments: string;
  paymentNotes: string;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Data local (Brasília no uso real) em yyyy-MM-dd. */
export const todayIso = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

export const defaultPaymentMethod = (clientDefaultTerms?: string | null) =>
  clientDefaultTerms?.trim() ? PAYMENT_METHOD.ConformeCadastro : PAYMENT_METHOD.AVista;

export const createDetailsDraft = (clientDefaultTerms?: string | null, now = new Date()): ProposalDetailsDraft => ({
  userId: "",
  laboratoryId: "",
  requestedAt: todayIso(now),
  language: PROPOSAL_LANGUAGE.Portugues,
  resultLanguage: null,
  hasCertificationBody: false,
  certificationBodyId: "",
  certificationBodyContactName: "",
  certificationBodyContactEmail: "",
  certificationBodyContactPhone: "",
  certificationBodyReference: "",
  deliverables: [],
  discountType: DISCOUNT_TYPE.Percentual,
  discountValue: "",
  paymentMethod: defaultPaymentMethod(clientDefaultTerms),
  installments: "",
  paymentNotes: "",
});

const toNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/** Revisão: começa com tudo o que a revisão atual tem. */
export const detailsDraftFromProposal = (proposal: ProposalDto): ProposalDetailsDraft => {
  const language = toNumber(proposal.language, PROPOSAL_LANGUAGE.Portugues);
  const resultLanguage = toNumber(proposal.resultLanguage, language);
  const body = proposal.certificationBody;
  const discountValue = proposal.discountValue ?? 0;

  return {
    userId: proposal.userId ?? "",
    laboratoryId: proposal.laboratoryId ?? "",
    requestedAt: proposal.requestedAt ?? "",
    language,
    resultLanguage: resultLanguage === language ? null : resultLanguage,
    hasCertificationBody: !!body,
    certificationBodyId: body?.id ?? "",
    certificationBodyContactName: body?.contactName ?? "",
    certificationBodyContactEmail: body?.contactEmail ?? "",
    certificationBodyContactPhone: body?.contactPhone ?? "",
    certificationBodyReference: body?.reference ?? "",
    deliverables: [...(proposal.deliverables ?? [])],
    discountType: toNumber(proposal.discountType, DISCOUNT_TYPE.Percentual),
    discountValue: discountValue > 0 ? String(discountValue) : "",
    paymentMethod: toNumber(proposal.paymentMethod, PAYMENT_METHOD.AVista),
    installments: proposal.installments ? String(proposal.installments) : "",
    paymentNotes: proposal.paymentNotes ?? "",
  };
};

/**
 * Nova proposta para um cliente que já tem propostas: repete laboratório, organismo,
 * entregáveis, idiomas e pagamento da última. Itens, desconto e data não são copiados.
 */
export const prefillFromLastProposal = (
  draft: ProposalDetailsDraft,
  last: ProposalDto,
  options: { clientDefaultTerms?: string | null; activeLaboratoryIds: string[]; activeBodyIds: string[] },
): ProposalDetailsDraft => {
  const previous = detailsDraftFromProposal(last);
  const hasTerms = !!options.clientDefaultTerms?.trim();
  const keepLab = previous.laboratoryId && options.activeLaboratoryIds.includes(previous.laboratoryId);
  const keepBody = previous.hasCertificationBody && options.activeBodyIds.includes(previous.certificationBodyId);
  const paymentMethod =
    previous.paymentMethod === PAYMENT_METHOD.ConformeCadastro && !hasTerms
      ? PAYMENT_METHOD.AVista
      : previous.paymentMethod;

  return {
    ...draft,
    laboratoryId: keepLab ? previous.laboratoryId : draft.laboratoryId,
    language: previous.language,
    resultLanguage: previous.resultLanguage,
    hasCertificationBody: !!keepBody,
    certificationBodyId: keepBody ? previous.certificationBodyId : "",
    certificationBodyContactName: keepBody ? previous.certificationBodyContactName : "",
    certificationBodyContactEmail: keepBody ? previous.certificationBodyContactEmail : "",
    certificationBodyContactPhone: keepBody ? previous.certificationBodyContactPhone : "",
    certificationBodyReference: "",
    deliverables: previous.deliverables,
    paymentMethod,
    installments: paymentMethod === PAYMENT_METHOD.Parcelado ? previous.installments : "",
    paymentNotes: previous.paymentNotes,
  };
};

/**
 * Número digitado no padrão brasileiro. Vazio = 0.
 * "10", "10,5", "1.234,56" e "1.500" (milhar) são aceitos; "10.5" continua decimal.
 */
export const parseDecimal = (value: string) => {
  const trimmed = value.trim().replace(/\s/g, "");
  if (!trimmed) return 0;
  let normalized = trimmed;
  if (trimmed.includes(",")) normalized = trimmed.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(trimmed)) normalized = trimmed.replace(/\./g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Mesmo cálculo do backend: percentual arredondado em 2 casas; valor limitado ao total. */
export const computeDiscount = (total: number | null, discountType: number, rawValue: string) => {
  if (total === null) return null;
  const value = parseDecimal(rawValue);
  if (!Number.isFinite(value)) return null;
  const amount =
    discountType === DISCOUNT_TYPE.Percentual ? round2((total * value) / 100) : Math.min(value, total);
  return { amount, finalPrice: round2(total - amount), percent: total > 0 ? (amount / total) * 100 : 0 };
};

/** Prévia do texto que vai para o documento (o backend grava o definitivo). */
export const buildPaymentTermsPreview = (
  draft: Pick<ProposalDetailsDraft, "paymentMethod" | "installments" | "paymentNotes">,
  clientDefaultTerms?: string | null,
): string | null => {
  let text: string | null = null;
  if (draft.paymentMethod === PAYMENT_METHOD.ConformeCadastro) text = clientDefaultTerms?.trim() || null;
  if (draft.paymentMethod === PAYMENT_METHOD.AVista) text = "À vista";
  if (draft.paymentMethod === PAYMENT_METHOD.Parcelado) {
    const installments = Number(draft.installments);
    text = Number.isInteger(installments) && installments >= 2 && installments <= 24 ? `Parcelado em ${installments} vezes` : null;
  }
  if (!text) return null;
  const notes = draft.paymentNotes.trim();
  return notes ? `${text} · ${notes}` : text;
};

/** Erro do campo de desconto, para mostrar no próprio campo. */
export const discountError = (
  draft: Pick<ProposalDetailsDraft, "discountType" | "discountValue">,
  total: number | null,
): string | null => {
  const discount = parseDecimal(draft.discountValue);
  if (!Number.isFinite(discount) || discount < 0) return "Informe um desconto válido.";
  if (draft.discountType === DISCOUNT_TYPE.Percentual && discount > 100) return "O desconto não pode passar de 100%.";
  if (draft.discountType === DISCOUNT_TYPE.Valor && total !== null && discount > total)
    return "O desconto não pode ser maior que o valor total da proposta.";
  return null;
};

export interface DetailsValidationContext {
  /** Total cheio da proposta; null quando ainda não dá para calcular. */
  total: number | null;
  /** Quantos laboratórios ativos existem (o campo só é obrigatório com mais de um). */
  activeLaboratories: number;
  clientDefaultTerms?: string | null;
  /** Revisão de proposta antiga pode não ter data da solicitação. */
  allowEmptyRequestedAt?: boolean;
  now?: Date;
}

/** Todas as pendências dos campos novos, no tom das mensagens de item. */
export const listDetailsIssues = (draft: ProposalDetailsDraft, context: DetailsValidationContext): string[] => {
  const issues: string[] = [];
  if (!draft.requestedAt && !context.allowEmptyRequestedAt) issues.push("Informe a data da solicitação.");
  if (draft.requestedAt && draft.requestedAt > todayIso(context.now)) issues.push("A data da solicitação não pode ser futura.");
  if (context.activeLaboratories > 1 && !draft.laboratoryId) issues.push("Selecione o laboratório.");
  if (draft.hasCertificationBody && !draft.certificationBodyId)
    issues.push("Selecione o organismo certificador ou desligue a opção.");

  const discount = discountError(draft, context.total);
  if (discount) issues.push(discount);

  if (draft.paymentMethod === PAYMENT_METHOD.ConformeCadastro && !context.clientDefaultTerms?.trim())
    issues.push("O cliente não tem condição de pagamento padrão. Escolha à vista ou parcelado.");
  if (draft.paymentMethod === PAYMENT_METHOD.Parcelado) {
    const installments = Number(draft.installments);
    if (!Number.isInteger(installments) || installments < 2 || installments > 24)
      issues.push("Informe o número de parcelas (de 2 a 24).");
  }

  return issues;
};

export const validateDetailsDraft = (draft: ProposalDetailsDraft, context: DetailsValidationContext): string | null =>
  listDetailsIssues(draft, context)[0] ?? null;

/**
 * Desfaz o "repetir da última proposta" só nos campos que ela preencheu e que a pessoa
 * não mexeu depois. O que foi editado depois do preenchimento fica.
 */
export const undoPrefill = (
  current: ProposalDetailsDraft,
  before: ProposalDetailsDraft,
  applied: ProposalDetailsDraft,
): ProposalDetailsDraft => {
  const next = { ...current } as Record<keyof ProposalDetailsDraft, unknown>;
  (Object.keys(applied) as (keyof ProposalDetailsDraft)[]).forEach((key) => {
    const untouched = JSON.stringify(current[key]) === JSON.stringify(applied[key]);
    if (untouched) next[key] = before[key];
  });
  return next as unknown as ProposalDetailsDraft;
};

export const detailsDraftToPayload = (
  draft: ProposalDetailsDraft,
  options: { isAdmin: boolean },
): ProposalDetailsPayload => ({
  userId: options.isAdmin && draft.userId ? draft.userId : undefined,
  laboratoryId: draft.laboratoryId || undefined,
  requestedAt: draft.requestedAt || undefined,
  language: draft.language,
  resultLanguage: draft.resultLanguage ?? draft.language,
  certificationBody: draft.hasCertificationBody && draft.certificationBodyId
    ? {
        id: draft.certificationBodyId,
        contactName: draft.certificationBodyContactName.trim(),
        contactEmail: draft.certificationBodyContactEmail.trim(),
        contactPhone: draft.certificationBodyContactPhone.trim(),
        reference: draft.certificationBodyReference.trim(),
      }
    : null,
  deliverables: [...draft.deliverables].sort((a, b) => a - b),
  discountType: draft.discountType,
  discountValue: parseDecimal(draft.discountValue) || 0,
  paymentMethod: draft.paymentMethod,
  installments: draft.paymentMethod === PAYMENT_METHOD.Parcelado ? Number(draft.installments) : undefined,
  paymentNotes: draft.paymentNotes.trim(),
});
