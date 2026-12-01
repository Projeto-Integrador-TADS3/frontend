/**
 * Formatação do histórico de auditoria. A API devolve valores crus do banco
 * (nomes de propriedade C#, "True"/"False", nomes de enum, GUIDs, JSON). Tudo aqui
 * é puro e testável; a tela só renderiza o resultado.
 */
import { PROPOSAL_STAGE_LABELS, PROPOSAL_STATUS_LABELS, SERVICE_TYPE_LABELS } from "@/lib/catalog";

/** Acima disso o texto é recolhido com "ver mais". */
export const AUDIT_LONG_TEXT_LIMIT = 160;
const AUDIT_PREVIEW_LENGTH = 120;

export const AUDIT_STRUCTURED_SUMMARY = "Conteúdo estruturado alterado";

/* ------------------------------------------------------------------ */
/* Campos                                                              */
/* ------------------------------------------------------------------ */

const COMMON_PROPERTY_LABELS: Record<string, string> = {
  Id: "Identificador",
  CreatedAt: "Criado em",
  UpdatedAt: "Atualizado em",
  Name: "Nome",
  Email: "E-mail",
  Phone: "Telefone",
  Version: "Versão",
  IsActive: "Ativo",
  Notes: "Observações",
};

const PROPOSAL_PROPERTY_LABELS: Record<string, string> = {
  CompanyId: "Cliente",
  UserId: "Responsável",
  Status: "Status",
  Stage: "Etapa",
  TotalPrice: "Valor bruto",
  Code: "Código",
  ApprovedAt: "Aprovada em",
  DecidedAt: "Decidida em",
  MaxDeadlineDays: "Prazo máximo (dias)",
  ExpectedDeliveryAt: "Entrega prevista",
  OriginalIssuedAt: "Emitida originalmente em",
  Notes: "Observações",
  Revision: "Revisão",
  PreviousRevisionId: "Revisão anterior",
  SupersededByProposalId: "Substituída pela proposta",
  SupersededAt: "Substituída em",
  RevisionReason: "Motivo da revisão",
  ClientName: "Razão social do cliente",
  ClientTradeName: "Nome fantasia do cliente",
  ClientCnpj: "CNPJ do cliente",
  ClientStateRegistration: "Inscrição estadual do cliente",
  ClientMunicipalRegistration: "Inscrição municipal do cliente",
  ClientEmail: "E-mail do cliente",
  ClientPhone: "Telefone do cliente",
  ClientFullAddress: "Endereço do cliente",
  ClientCity: "Cidade do cliente",
  ClientState: "UF do cliente",
  ClientVersion: "Versão do cadastro do cliente",
  ContactId: "Contato",
  ContactName: "Nome do contato",
  ContactEmail: "E-mail do contato",
  ContactPhone: "Telefone do contato",
  ContactRole: "Cargo do contato",
  TotalEquipmentQuantity: "Qtd. de equipamentos",
  TotalSampleQuantity: "Qtd. de amostras",
  LaboratoryId: "Laboratório",
  LaboratoryName: "Nome do laboratório",
  RequestedAt: "Solicitada em",
  Language: "Idioma da proposta",
  ResultLanguage: "Idioma dos resultados",
  CertificationBodyId: "Organismo certificador",
  CertificationBodyName: "Nome do organismo certificador",
  CertificationBodyKind: "Tipo de organismo certificador",
  CertificationBodyContactName: "Contato do organismo certificador",
  CertificationBodyContactEmail: "E-mail do organismo certificador",
  CertificationBodyContactPhone: "Telefone do organismo certificador",
  CertificationBodyReference: "Referência do organismo certificador",
  DeliverableCodes: "Entregáveis",
  InternalValue: "Valor interno",
  SubcontractedValue: "Valor subcontratado",
  DiscountType: "Tipo de desconto",
  DiscountValue: "Desconto",
  DiscountAmount: "Valor do desconto",
  FinalPrice: "Valor final",
  PaymentMethod: "Forma de pagamento",
  Installments: "Parcelas",
  PaymentNotes: "Observações de pagamento",
  PaymentTermsText: "Condições de pagamento",
  DocumentFrozenAt: "Texto do documento congelado em",
  SharedAt: "Link enviado ao cliente",
};

const DOCUMENT_SETTINGS_PROPERTY_LABELS: Record<string, string> = {
  LegalName: "Razão social",
  TradeName: "Nome fantasia",
  Cnpj: "CNPJ",
  StateRegistration: "Inscrição estadual",
  Address: "Endereço",
  Phone: "Telefone",
  Email: "E-mail",
  Website: "Site",
  Accreditation: "Acreditação",
  ValidityDays: "Validade (dias)",
  UpdatedByName: "Atualizado por",
  LogoSha256: "Logo",
  LogoContentType: "Tipo da logo",
};

const EQUIPMENT_PROPERTY_LABELS: Record<string, string> = {
  Name: "Nome",
  ManufacturerId: "Fabricante",
  Model: "Modelo",
  Requirement: "Requisito",
  Scope: "Escopo",
  CriticalAnalysisId: "Análise crítica",
  IsActive: "Ativo",
};

const EQUIPMENT_PHOTO_PROPERTY_LABELS: Record<string, string> = {
  EquipmentId: "Equipamento",
  S3Key: "Arquivo",
  ContentType: "Tipo do arquivo",
  SizeBytes: "Tamanho (bytes)",
  IsPrimary: "Foto principal",
  Order: "Ordem",
  IsDeleted: "Foto excluída",
  DeletedAt: "Excluída em",
};

const SERVICE_PROPERTY_LABELS: Record<string, string> = {
  EquipmentId: "Equipamento",
  Description: "Descrição",
  Price: "Preço",
  BasePrice: "Preço base",
  FinancialPrice: "Preço financeiro",
  CommercialPrice: "Preço comercial",
  CommercialWeight: "Peso comercial",
  DeadlineDays: "Prazo (dias)",
  Type: "Tipo",
};

const MANUFACTURER_PROPERTY_LABELS: Record<string, string> = {
  Name: "Nome",
};

const CRITICAL_ANALYSIS_PROPERTY_LABELS: Record<string, string> = {
  Title: "Título",
  Content: "Conteúdo",
  EngineerHours: "Horas de engenheiro",
  TechnicianHours: "Horas de técnico",
};

const CLIENT_PROPERTY_LABELS: Record<string, string> = {
  Name: "Razão social",
  TradeName: "Nome fantasia",
  Cnpj: "CNPJ",
  StateRegistration: "Inscrição estadual",
  MunicipalRegistration: "Inscrição municipal",
  Email: "E-mail",
  Phone: "Telefone",
  Website: "Site",
  Segment: "Segmento",
  DefaultPaymentTerms: "Condição de pagamento",
  Address: "Endereço",
  City: "Cidade",
  State: "UF",
};

const USER_PROPERTY_LABELS: Record<string, string> = {
  Name: "Nome",
  Email: "E-mail",
  Cpf: "CPF",
  Role: "Perfil",
};

const CONTACT_PROPERTY_LABELS: Record<string, string> = {
  CompanyId: "Cliente",
  Name: "Nome",
  Email: "E-mail",
  Phone: "Telefone",
  Role: "Cargo",
};

const ENTITY_PROPERTY_LABELS: Record<string, Record<string, string>> = {
  Proposal: PROPOSAL_PROPERTY_LABELS,
  ProposalDocumentSettings: DOCUMENT_SETTINGS_PROPERTY_LABELS,
  Equipment: EQUIPMENT_PROPERTY_LABELS,
  EquipmentPhoto: EQUIPMENT_PHOTO_PROPERTY_LABELS,
  Service: SERVICE_PROPERTY_LABELS,
  Manufacturer: MANUFACTURER_PROPERTY_LABELS,
  CriticalAnalysis: CRITICAL_ANALYSIS_PROPERTY_LABELS,
  Client: CLIENT_PROPERTY_LABELS,
  Company: CLIENT_PROPERTY_LABELS,
  Contact: CONTACT_PROPERTY_LABELS,
  User: USER_PROPERTY_LABELS,
};

/** "SupersededByProposalId" -> "Superseded By Proposal Id" (fallback para campos desconhecidos). */
export const humanizePropertyName = (name: string) => {
  const spaced = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export const getAuditPropertyLabel = (entityName: string, propertyName: string) =>
  ENTITY_PROPERTY_LABELS[entityName]?.[propertyName] ??
  COMMON_PROPERTY_LABELS[propertyName] ??
  humanizePropertyName(propertyName);

/**
 * Colunas que nunca devem aparecer: blobs JSON técnicos (linhas antigas ainda existem
 * no banco, o backend já não as grava) e segredos.
 */
export const isHiddenAuditProperty = (propertyName: string | null | undefined) =>
  !!propertyName && (/json$/i.test(propertyName) || /^passwordhash$/i.test(propertyName));

/* ------------------------------------------------------------------ */
/* Datas                                                               */
/* ------------------------------------------------------------------ */

export interface ParsedAuditDate {
  date: Date;
  /** false para datas puras (DateOnly): não sofrem conversão de fuso. */
  hasTime: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/i;
// Cultura invariante do .NET (linhas legadas): MM/dd/yyyy HH:mm:ss, 24 h.
const INVARIANT_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AP]M))?)?$/i;

/** Lê ISO-8601 (UTC) e o formato invariante legado MM/dd/yyyy HH:mm:ss (tratado como UTC). */
export const parseAuditDate = (raw: string): ParsedAuditDate | null => {
  const text = raw.trim();

  const iso = ISO_DATE.exec(text);
  if (iso) {
    const [, y, mo, d, h, mi, s, zone] = iso;
    const hasTime = h !== undefined;
    let ms = Date.UTC(+y, +mo - 1, +d, hasTime ? +h : 0, hasTime ? +mi : 0, s ? +s : 0);
    if (zone && zone.toUpperCase() !== "Z") {
      const sign = zone.startsWith("-") ? -1 : 1;
      const digits = zone.slice(1).replace(":", "");
      ms -= sign * (+digits.slice(0, 2) * 60 + +digits.slice(2, 4)) * 60_000;
    }
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : { date, hasTime };
  }

  const legacy = INVARIANT_DATE.exec(text);
  if (legacy) {
    let month = +legacy[1];
    let day = +legacy[2];
    if (month > 12 && day <= 12) [month, day] = [day, month];
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const hasTime = legacy[4] !== undefined;
    let hour = hasTime ? +legacy[4] : 0;
    const meridiem = legacy[7]?.toUpperCase();
    if (meridiem === "PM" && hour < 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;
    const date = new Date(Date.UTC(+legacy[3], month - 1, day, hour, hasTime ? +legacy[5] : 0, legacy[6] ? +legacy[6] : 0));
    return Number.isNaN(date.getTime()) ? null : { date, hasTime };
  }

  return null;
};

const pad = (value: number | string) => String(value).padStart(2, "0");

const formatParts = (date: Date, withTime: boolean, timeZone?: string) => {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const day = `${get("day")}/${get("month")}/${get("year")}`;
  return withTime ? `${day} ${pad(get("hour"))}:${get("minute")}` : day;
};

/**
 * dd/MM/yyyy HH:mm no fuso do navegador (ou em `timeZone`, usado nos testes).
 * Aceita ISO e o formato legado; texto que não é data volta como veio.
 */
export const formatAuditDateTime = (raw: string, timeZone?: string) => {
  const parsed = parseAuditDate(raw);
  if (!parsed) return raw;
  // Datas puras ficam em UTC para o dia não "voltar" por causa do fuso.
  return formatParts(parsed.date, parsed.hasTime, parsed.hasTime ? timeZone : "UTC");
};

/* ------------------------------------------------------------------ */
/* Valores                                                             */
/* ------------------------------------------------------------------ */

type EnumDefinition = Record<string, { value: number; label: string }>;

const buildEnum = (names: Record<string, number>, labels: Record<number, string>): EnumDefinition =>
  Object.fromEntries(
    Object.entries(names).map(([name, value]) => [name, { value, label: labels[value] ?? name }]),
  );

const ENUM_BY_PROPERTY: Record<string, EnumDefinition> = {
  Status: buildEnum({ Emitida: 1, Aprovada: 2, Reprovada: 3 }, PROPOSAL_STATUS_LABELS),
  Stage: buildEnum(
    { EmAnalise: 1, AguardandoCliente: 2, EmExecucao: 3, Concluida: 4 },
    PROPOSAL_STAGE_LABELS,
  ),
  Type: buildEnum({ Interno: 1, Externo: 2 }, SERVICE_TYPE_LABELS),
  Role: buildEnum({ Admin: 1, Comercial: 2, Engenheiro: 3 }, { 1: "Admin", 2: "Comercial", 3: "Engenheiro" }),
  Language: buildEnum({ Portugues: 1, Ingles: 2 }, { 1: "Português", 2: "Inglês" }),
  ResultLanguage: buildEnum({ Portugues: 1, Ingles: 2 }, { 1: "Português", 2: "Inglês" }),
  DiscountType: buildEnum({ Percentual: 1, Valor: 2 }, { 1: "Percentual", 2: "Valor" }),
  PaymentMethod: buildEnum(
    { ConformeCadastro: 1, AVista: 2, Parcelado: 3 },
    { 1: "Conforme cadastro", 2: "À vista", 3: "Parcelado" },
  ),
  CertificationBodyKind: buildEnum({ OCD: 1, OCP: 2, Outro: 3 }, { 1: "OCD", 2: "OCP", 3: "Outro" }),
};

const MONEY_PROPERTIES = new Set([
  "TotalPrice",
  "FinalPrice",
  "InternalValue",
  "SubcontractedValue",
  "DiscountAmount",
  "Price",
  "BasePrice",
  "FinancialPrice",
  "CommercialPrice",
  "HourlyRate",
  "Subtotal",
]);

const HOUR_PROPERTIES = new Set(["EngineerHours", "TechnicianHours", "Hours"]);

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";
const DECIMAL = /^-?\d+(?:\.\d+)?$/;

export type AuditValueKind = "empty" | "text" | "structured" | "long";

export interface FormattedAuditValue {
  kind: AuditValueKind;
  /** Texto curto para exibir (já traduzido). */
  text: string;
  /** Texto completo, presente só para kind "long" (e para GUIDs, como dica). */
  full?: string;
}

const EMPTY_VALUE: FormattedAuditValue = { kind: "empty", text: "vazio" };

const formatEnum = (propertyName: string, raw: string) => {
  const definition = ENUM_BY_PROPERTY[propertyName];
  if (!definition) return null;
  const byName = definition[raw];
  if (byName) return byName.label;
  if (/^\d+$/.test(raw)) {
    const byValue = Object.values(definition).find((entry) => entry.value === Number(raw));
    if (byValue) return byValue.label;
  }
  return null;
};

const formatNumber = (propertyName: string, raw: string) => {
  if (!DECIMAL.test(raw)) return null;
  const value = Number(raw);
  if (MONEY_PROPERTIES.has(propertyName)) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  }
  if (HOUR_PROPERTIES.has(propertyName)) {
    return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value)} h`;
  }
  return null;
};

/** Nunca devolve o valor cru de JSON/GUID/texto gigante: sempre algo legível e curto. */
export const formatAuditValue = (
  propertyName: string,
  raw: string | null | undefined,
  timeZone?: string,
): FormattedAuditValue => {
  if (raw === null || raw === undefined) return EMPTY_VALUE;
  const value = raw.trim();
  if (value === "" || value === EMPTY_GUID) return EMPTY_VALUE;

  if (value.startsWith("{") || value.startsWith("[")) {
    return { kind: "structured", text: AUDIT_STRUCTURED_SUMMARY };
  }

  if (/^true$/i.test(value)) return { kind: "text", text: "Sim" };
  if (/^false$/i.test(value)) return { kind: "text", text: "Não" };

  if (GUID.test(value)) {
    return { kind: "text", text: `#${value.slice(0, 8).toLowerCase()}`, full: value };
  }

  const parsedDate = parseAuditDate(value);
  if (parsedDate) return { kind: "text", text: formatAuditDateTime(value, timeZone) };

  const enumLabel = formatEnum(propertyName, value);
  if (enumLabel) return { kind: "text", text: enumLabel };

  const numberLabel = formatNumber(propertyName, value);
  if (numberLabel) return { kind: "text", text: numberLabel };

  if (value.length > AUDIT_LONG_TEXT_LIMIT) {
    return {
      kind: "long",
      text: `${value.slice(0, AUDIT_PREVIEW_LENGTH).trimEnd()}…`,
      full: value,
    };
  }

  return { kind: "text", text: value };
};

/* ------------------------------------------------------------------ */
/* Linhas                                                              */
/* ------------------------------------------------------------------ */

export interface AuditRowLike {
  entityName: string;
  propertyName: string | null;
  oldValue: string | null;
  newValue: string | null;
  changedByUserName?: string | null;
  changedAt?: string;
}

export const isHiddenAuditRow = (row: Pick<AuditRowLike, "propertyName">) =>
  isHiddenAuditProperty(row.propertyName);

/** Texto pesquisável: o que o usuário vê na tela (traduzido), não o valor cru. */
export const buildAuditSearchText = (
  row: AuditRowLike,
  entityLabel: string,
  timeZone?: string,
): string => {
  const parts: (string | null | undefined)[] = [entityLabel, row.changedByUserName];
  if (row.changedAt) parts.push(formatAuditDateTime(row.changedAt, timeZone));
  if (row.propertyName) {
    parts.push(getAuditPropertyLabel(row.entityName, row.propertyName));
    for (const raw of [row.oldValue, row.newValue]) {
      const formatted = formatAuditValue(row.propertyName, raw, timeZone);
      if (formatted.kind === "empty") continue;
      parts.push(formatted.kind === "long" ? formatted.full : formatted.text, formatted.full);
    }
  }
  return parts
    .filter((part): part is string => !!part)
    .join(" ")
    .toLowerCase();
};
