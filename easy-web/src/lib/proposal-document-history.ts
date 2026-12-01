/** Resumo, em frases, do que mudou entre duas versões do modelo da proposta. */
import type { DocumentClauseDto, DocumentTextSetDto, ProposalDocumentVersionSnapshot } from "@/lib/catalog";

export type ModelSnapshot = Pick<
  ProposalDocumentVersionSnapshot,
  | "legalName" | "tradeName" | "cnpj" | "stateRegistration" | "address" | "phone" | "email" | "website"
  | "accreditation" | "validityDays" | "texts" | "signatories" | "logoSha256" | "sealSha256" | "inmetroSealSha256" | "sealImageOnly"
>;

const COMPANY_FIELDS: [keyof ModelSnapshot, string][] = [
  ["legalName", "razão social"],
  ["tradeName", "nome fantasia"],
  ["cnpj", "CNPJ"],
  ["stateRegistration", "inscrição estadual"],
  ["address", "endereço"],
  ["phone", "telefone"],
  ["email", "e-mail"],
  ["website", "site"],
  ["accreditation", "acreditação"],
];

const LANGS: ["pt" | "en", string][] = [
  ["pt", "português"],
  ["en", "inglês"],
];

const snapshotClauses = (set: DocumentTextSetDto | undefined): DocumentClauseDto[] => set?.clauses ?? [];

const clauseLabel = (clause: DocumentClauseDto) => clause.title.trim() || clause.text.trim().slice(0, 40);

/** Frases curtas do que mudou de uma versão para a seguinte, para o histórico. */
export const summarizeModelChange = (previous: ModelSnapshot | null, next: ModelSnapshot): string[] => {
  if (!previous) return ["Versão inicial do modelo"];
  const lines: string[] = [];

  const company = COMPANY_FIELDS.filter(([key]) => (previous[key] ?? "") !== (next[key] ?? "")).map(([, label]) => label);
  if (company.length > 0) lines.push(`Dados da empresa: ${company.join(", ")}`);
  if (previous.validityDays !== next.validityDays)
    lines.push(`Validade: ${previous.validityDays} → ${next.validityDays} dias`);
  if ((previous.logoSha256 ?? "") !== (next.logoSha256 ?? "")) {
    lines.push(!next.logoSha256 ? "Logo removida" : !previous.logoSha256 ? "Logo adicionada" : "Logo trocada");
  }
  // Versões anteriores ao selo não têm estes campos: contam como "sem imagem" e "texto e imagem".
  const sealBefore = previous.sealSha256 ?? "";
  const sealAfter = next.sealSha256 ?? "";
  if (sealBefore !== sealAfter) {
    lines.push(
      !sealAfter
        ? "Imagem do selo Anatel removida"
        : !sealBefore
          ? "Imagem do selo Anatel adicionada"
          : "Imagem do selo Anatel trocada",
    );
  }
  const inmetroBefore = previous.inmetroSealSha256 ?? "";
  const inmetroAfter = next.inmetroSealSha256 ?? "";
  if (inmetroBefore !== inmetroAfter) {
    lines.push(
      !inmetroAfter
        ? "Imagem do selo Inmetro removida"
        : !inmetroBefore
          ? "Imagem do selo Inmetro adicionada"
          : "Imagem do selo Inmetro trocada",
    );
  }
  if (!!previous.sealImageOnly !== !!next.sealImageOnly) {
    lines.push(next.sealImageOnly ? "Modo do selo alterado: só a imagem" : "Modo do selo alterado: imagem e texto");
  }

  LANGS.forEach(([key, name]) => {
    const before = previous.texts?.[key];
    const after = next.texts?.[key];
    if ((before?.intro ?? "") !== (after?.intro ?? "")) lines.push(`Abertura (${name}) alterada`);
    if ((before?.anatelNotice ?? "") !== (after?.anatelNotice ?? "")) lines.push(`Aviso da homologação Anatel (${name}) alterado`);
    if ((before?.closing ?? "") !== (after?.closing ?? "")) lines.push(`Fechamento (${name}) alterado`);

    const was = snapshotClauses(before);
    const now = snapshotClauses(after);
    now.filter((c) => !was.some((w) => w.id === c.id)).forEach((c) => lines.push(`Cláusula adicionada (${name}): ${clauseLabel(c)}`));
    was.filter((w) => !now.some((c) => c.id === w.id)).forEach((w) => lines.push(`Cláusula removida (${name}): ${clauseLabel(w)}`));
    now.forEach((c) => {
      const old = was.find((w) => w.id === c.id);
      if (!old) return;
      if (old.title.trim() !== c.title.trim() || old.text.trim() !== c.text.trim())
        lines.push(`Cláusula editada (${name}): ${clauseLabel(c)}`);
      else if (old.isRequired !== c.isRequired || old.isEnabledByDefault !== c.isEnabledByDefault)
        lines.push(`Cláusula com regra alterada (${name}): ${clauseLabel(c)}`);
    });
    const common = now.filter((c) => was.some((w) => w.id === c.id)).map((c) => c.id);
    const commonBefore = was.filter((w) => now.some((c) => c.id === w.id)).map((w) => w.id);
    if (common.join("|") !== commonBefore.join("|")) lines.push(`Ordem das cláusulas (${name}) alterada`);
  });

  const names = (list: ModelSnapshot["signatories"]) => (list ?? []).map((s) => `${s.name}|${s.title}|${s.registration}`).join(";");
  if (names(previous.signatories) !== names(next.signatories)) lines.push("Responsáveis técnicos alterados");

  return lines.length > 0 ? lines : ["Salvo sem mudanças de conteúdo"];
};

