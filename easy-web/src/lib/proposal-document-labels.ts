/** Rótulos fixos do documento da proposta em português e inglês, e formatação de datas e valores por idioma. */
/** Idioma dos rótulos fixos do documento. Textos digitados saem como foram escritos. */
export type DocLang = "pt" | "en";

export const docLang = (language?: number | null): DocLang => (Number(language) === 2 ? "en" : "pt");

export interface DocLabels {
  title: string;
  proposalNo: string;
  issuedOn: string;
  validUntil: string;
  client: string;
  cnpj: string;
  stateReg: string;
  municipalReg: string;
  address: string;
  contact: string;
  requestedVia: string;
  reference: string;
  laboratory: string;
  requestedOn: string;
  scope: string;
  manufacturer: string;
  technology: string;
  requirement: string;
  unitOne: string;
  unitMany: string;
  sampleOne: string;
  sampleMany: string;
  service: string;
  deadline: string;
  unitPrice: string;
  total: string;
  subtotal: string;
  discount: string;
  finalPrice: string;
  days: string;
  summary: string;
  payment: string;
  paymentToAgree: string;
  maxDeadline: string;
  deliverables: string;
  included: string;
  notIncluded: string;
  anatelGroup: string;
  inmetroGroup: string;
  resultLanguage: string;
  terms: string;
  notes: string;
  signatures: string;
  commercialResponsible: string;
  technicalResponsible: string;
  clientAcceptance: string;
  acceptanceText: string;
  name: string;
  date: string;
  superseded: string;
  tel: string;
  deliverable: Record<number, string>;
  languageNames: Record<number, string>;
}

const PT: DocLabels = {
  title: "Proposta técnica e comercial",
  proposalNo: "Proposta nº",
  issuedOn: "Emitida em",
  validUntil: "Válida até",
  client: "Cliente",
  cnpj: "CNPJ",
  stateReg: "Inscrição estadual",
  municipalReg: "Inscrição municipal",
  address: "Endereço",
  contact: "Contato",
  requestedVia: "Solicitada via",
  reference: "Referência",
  laboratory: "Laboratório",
  requestedOn: "Solicitação recebida em",
  scope: "Escopo e valores",
  manufacturer: "Fabricante",
  technology: "Tecnologia",
  requirement: "Requisito",
  unitOne: "equipamento",
  unitMany: "equipamentos",
  sampleOne: "amostra",
  sampleMany: "amostras",
  service: "Serviço",
  deadline: "Prazo",
  unitPrice: "Valor unitário",
  total: "Total",
  subtotal: "Subtotal",
  discount: "Desconto",
  finalPrice: "Valor total da proposta",
  days: "dias",
  summary: "Resumo",
  payment: "Condição de pagamento",
  paymentToAgree: "A combinar",
  maxDeadline: "Prazo máximo de execução",
  deliverables: "Entregáveis",
  included: "Incluso",
  notIncluded: "Não incluso neste escopo",
  anatelGroup: "Selo e Certificado Anatel",
  inmetroGroup: "Selo Inmetro",
  resultLanguage: "Idioma do resultado",
  terms: "Condições gerais",
  notes: "Observações",
  signatures: "Responsáveis",
  commercialResponsible: "Responsável comercial",
  technicalResponsible: "Responsável técnico",
  clientAcceptance: "Aceite do cliente",
  acceptanceText: "Declaro que li e aceito os termos desta proposta.",
  name: "Nome",
  date: "Data",
  superseded: "Revisão substituída",
  tel: "Tel.",
  deliverable: {
    1: "Certificado de calibração",
    2: "Certificado de ensaio",
    3: "Selo Anatel",
    4: "Certificado Anatel",
    5: "Selo Inmetro",
  },
  languageNames: { 1: "Português", 2: "Inglês" },
};

const EN: DocLabels = {
  title: "Technical and commercial proposal",
  proposalNo: "Proposal no.",
  issuedOn: "Issued on",
  validUntil: "Valid until",
  client: "Customer",
  cnpj: "CNPJ (Tax ID)",
  stateReg: "State registration",
  municipalReg: "Municipal registration",
  address: "Address",
  contact: "Contact",
  requestedVia: "Requested via",
  reference: "Reference",
  laboratory: "Laboratory",
  requestedOn: "Request received on",
  scope: "Scope and prices",
  manufacturer: "Manufacturer",
  technology: "Technology",
  requirement: "Requirement",
  unitOne: "unit",
  unitMany: "units",
  sampleOne: "sample",
  sampleMany: "samples",
  service: "Service",
  deadline: "Lead time",
  unitPrice: "Unit price",
  total: "Total",
  subtotal: "Subtotal",
  discount: "Discount",
  finalPrice: "Total proposal value",
  days: "days",
  summary: "Summary",
  payment: "Payment terms",
  paymentToAgree: "To be agreed",
  maxDeadline: "Maximum lead time",
  deliverables: "Deliverables",
  included: "Included",
  notIncluded: "Not included in this scope",
  anatelGroup: "Anatel seal and certificate",
  inmetroGroup: "Inmetro seal",
  resultLanguage: "Result language",
  terms: "General terms",
  notes: "Notes",
  signatures: "Responsible parties",
  commercialResponsible: "Commercial representative",
  technicalResponsible: "Technical responsible",
  clientAcceptance: "Customer acceptance",
  acceptanceText: "I have read and accept the terms of this proposal.",
  name: "Name",
  date: "Date",
  superseded: "Superseded revision",
  tel: "Tel.",
  deliverable: {
    1: "Calibration certificate",
    2: "Test certificate / report",
    3: "Anatel seal",
    4: "Anatel certificate",
    5: "Inmetro seal",
  },
  languageNames: { 1: "Portuguese", 2: "English" },
};

export const docLabels = (lang: DocLang): DocLabels => (lang === "en" ? EN : PT);

const LOCALE: Record<DocLang, string> = { pt: "pt-BR", en: "en-US" };

export const formatDocMoney = (value: number | null | undefined, lang: DocLang) =>
  Number(value ?? 0).toLocaleString(LOCALE[lang], { style: "currency", currency: "BRL" });

/** Aceita "yyyy-MM-dd" (data pura, sem deslocar o dia) ou um instante ISO (em horário de Brasília). */
export const formatDocDate = (value: string | null | undefined, lang: DocLang) => {
  if (!value) return "";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return "";
  const zone = dateOnly ? {} : { timeZone: "America/Sao_Paulo" };
  // Em inglês, mês por extenso curto ("30 Nov 2026"): 11/12 não pode ser lido como dia ou mês.
  return lang === "en"
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", ...zone })
    : date.toLocaleDateString(LOCALE[lang], zone);
};

/**
 * A condição de pagamento é gravada em português pela API. Em proposta em inglês, traduz as duas
 * frases padrão ("À vista" e "Parcelado em N vezes"); condição do cadastro do cliente e observações
 * digitadas ficam como foram escritas.
 */
export const translatePaymentText = (text: string, lang: DocLang): string => {
  if (lang !== "en") return text;
  return text
    .replace(/^À vista/, "Upfront payment")
    .replace(/^Parcelado em (\d+) vezes/, "$1 installments");
};
