import { describe, expect, it } from "vitest";
import type { DocumentClauseDto, ProposalDocumentOverrideDto } from "@/lib/catalog";
import { moveItem } from "@/lib/clause-list";
import { legacyHashToPath } from "@/lib/legacy-links";
import { SEAL_MAX_HEIGHT, SEAL_MAX_WIDTH, fitWithin, isAcceptedLogoType } from "@/lib/logo-image";
import { summarizeModelChange } from "@/lib/proposal-document-history";
import { docLang, formatDocDate, formatDocMoney, translatePaymentText } from "@/lib/proposal-document-labels";
import {
  applyTokens,
  areDraftsEqual,
  buildDeliverablesView,
  countDraftChanges,
  describeDraftChanges,
  draftFromTexts,
  draftToRequest,
  isDraftSameAsModel,
  textsForLanguage,
  buildTokenValues,
  defaultOverrideClauses,
  describeSignatory,
  draftFromDocument,
  draftToPayload,
  isDraftDirty,
  listDraftIssues,
  resolveDocumentContent,
  resolveSealDisplay,
  findUnknownTokens,
  htmlToLines,
  splitParagraphs,
} from "@/lib/proposal-document";
import { buildSampleDocument } from "@/lib/proposal-document-sample";

const template = {
  legalName: "Lab Exemplo Ltda",
  tradeName: "Lab Exemplo",
  cnpj: "00.000.000/0001-00",
  stateRegistration: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  accreditation: "",
  logoDataUrl: "",
  validityDays: 30,
  texts: { intro: "", anatelNotice: "", closing: "", clauses: [] },
  signatories: [],
};

describe("textos com campos", () => {
  it("troca campos conhecidos e deixa os desconhecidos como estão", () => {
    expect(applyTokens("Olá {cliente}, {nada}.", { cliente: "ACME" })).toBe("Olá ACME, {nada}.");
  });

  it("aceita espaços dentro das chaves", () => {
    expect(applyTokens("{ cliente }", { cliente: "ACME" })).toBe("ACME");
  });

  it("não quebra com valor igual a nome de propriedade de objeto", () => {
    expect(applyTokens("{constructor}", {})).toBe("{constructor}");
  });

  it("lista campos que não existem, sem repetir", () => {
    expect(findUnknownTokens("{cliente} {foo} {foo} {bar}", ["cliente"])).toEqual(["foo", "bar"]);
    expect(findUnknownTokens("sem campos", ["cliente"])).toEqual([]);
  });

  it("monta os valores a partir da proposta de exemplo", () => {
    const doc = buildSampleDocument(template, { language: 1, withAnatel: true });
    const values = buildTokenValues(doc);
    expect(values.cliente).toBe("Telecom Exemplo");
    expect(values.contato).toBe("Marcos Oliveira");
    expect(values.emissor).toBe("Lab Exemplo");
    expect(values.validade_dias).toBe("30");
    expect(values.validade).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });

  it("contato cai no nome do cliente quando não há contato", () => {
    const doc = buildSampleDocument(template, { language: 1, withAnatel: false });
    doc.proposal.client.contact = null;
    expect(buildTokenValues(doc).contato).toBe("Telecom Exemplo");
  });
});

describe("parágrafos", () => {
  it("separa parágrafos por linha em branco", () => {
    expect(splitParagraphs("a\n\n\nb\r\n\r\nc")).toEqual(["a", "b", "c"]);
    expect(splitParagraphs("   ")).toEqual([]);
  });
});

describe("escopo em HTML vira texto puro", () => {
  it("remove tags, mantém listas e quebras", () => {
    expect(htmlToLines("<p>Ensaios</p><ul><li>A</li><li>B &amp; C</li></ul>")).toEqual(["Ensaios", "• A", "• B & C"]);
  });

  it("não deixa script ou atributo passar como HTML", () => {
    const lines = htmlToLines('<p onclick="x()">oi</p><script>alert(1)</script><img src=x onerror=alert(1)>');
    expect(lines.join(" ")).not.toContain("<");
    expect(lines).toEqual(["oi"]);
  });

  it("vazio e nulo", () => {
    expect(htmlToLines(null)).toEqual([]);
    expect(htmlToLines("")).toEqual([]);
  });
});

describe("entregáveis e aviso da homologação Anatel", () => {
  it("com selo: aparece e não há aviso de exclusão", () => {
    expect(buildDeliverablesView([3, 1])).toMatchObject({ included: [1, 3], hasAnatel: true, anatelExcluded: false });
  });

  it("só com certificado Anatel também conta como Anatel", () => {
    expect(buildDeliverablesView([4])).toMatchObject({ included: [4], hasAnatel: true, anatelExcluded: false });
  });

  it("sem Anatel mas com outros entregáveis: avisa que não está incluso", () => {
    expect(buildDeliverablesView([1])).toMatchObject({ included: [1], hasAnatel: false, anatelExcluded: true });
  });

  it("sem nenhum entregável: a seção some e não fala da Anatel", () => {
    expect(buildDeliverablesView([])).toEqual({
      included: [],
      hasAnatel: false,
      anatelExcluded: false,
      hasInmetro: false,
      inmetroExcluded: false,
    });
    expect(buildDeliverablesView(undefined).anatelExcluded).toBe(false);
    expect(buildDeliverablesView(undefined).inmetroExcluded).toBe(false);
  });

  it("Selo Inmetro (5) é independente: não conta como Anatel nem aciona o aviso da homologação", () => {
    expect(buildDeliverablesView([5])).toEqual({
      included: [5],
      hasAnatel: false,
      anatelExcluded: true,
      hasInmetro: true,
      inmetroExcluded: false,
    });
    expect(buildDeliverablesView([1, 5]).hasAnatel).toBe(false);
  });

  it("Anatel e Inmetro juntos: nenhuma linha de exclusão", () => {
    expect(buildDeliverablesView([5, 3, 4, 1])).toEqual({
      included: [1, 3, 4, 5],
      hasAnatel: true,
      anatelExcluded: false,
      hasInmetro: true,
      inmetroExcluded: false,
    });
  });

  it("com outros entregáveis e sem o Selo Inmetro: avisa que não está incluso, sem mexer no grupo Anatel", () => {
    expect(buildDeliverablesView([3])).toMatchObject({ hasAnatel: true, anatelExcluded: false, hasInmetro: false, inmetroExcluded: true });
    expect(buildDeliverablesView([1])).toMatchObject({ anatelExcluded: true, inmetroExcluded: true });
  });

  it("ignora repetidos", () => {
    expect(buildDeliverablesView([3, 3, 3]).included).toEqual([3]);
  });
});

describe("formatação", () => {
  it("idioma da proposta", () => {
    expect(docLang(2)).toBe("en");
    expect(docLang(1)).toBe("pt");
    expect(docLang(undefined)).toBe("pt");
  });

  it("data pura não muda de dia por fuso", () => {
    expect(formatDocDate("2026-11-30", "pt")).toBe("30/11/2026");
    expect(formatDocDate("2026-11-30", "en")).toBe("30 Nov 2026");
  });

  it("instante ISO usa o dia de Brasília", () => {
    expect(formatDocDate("2026-12-01T01:30:00Z", "pt")).toBe("30/11/2026");
  });

  it("data vazia ou inválida não quebra", () => {
    expect(formatDocDate(null, "pt")).toBe("");
    expect(formatDocDate("lixo", "pt")).toBe("");
  });

  it("moeda em reais nos dois idiomas", () => {
    expect(formatDocMoney(1234.5, "pt").replace(/\s/g, " ")).toBe("R$ 1.234,50");
    expect(formatDocMoney(1234.5, "en")).toContain("1,234.50");
  });

  it("condição de pagamento padrão é traduzida em proposta em inglês", () => {
    expect(translatePaymentText("À vista", "en")).toBe("Upfront payment");
    expect(translatePaymentText("Parcelado em 3 vezes · boleto", "en")).toBe("3 installments · boleto");
    expect(translatePaymentText("Faturado 28 DDL", "en")).toBe("Faturado 28 DDL");
    expect(translatePaymentText("À vista", "pt")).toBe("À vista");
  });

  it("assinatura: cargo e registro só quando existem", () => {
    expect(describeSignatory({ title: "Engenheiro", registration: "CREA 1" })).toBe("Engenheiro · CREA 1");
    expect(describeSignatory({ title: "", registration: " " })).toBe("");
  });
});

const clause = (id: string, over: Partial<DocumentClauseDto> = {}): DocumentClauseDto => ({
  id,
  title: `Título ${id}`,
  text: `Texto ${id}`,
  isRequired: false,
  isEnabledByDefault: true,
  ...over,
});

const docWith = (clauses: DocumentClauseDto[], override: ProposalDocumentOverrideDto | null = null) => {
  const doc = buildSampleDocument({ ...template, texts: { intro: "Abertura", anatelNotice: "Aviso", closing: "Fim", clauses } }, { language: 1, withAnatel: true });
  return { ...doc, override };
};

describe("conteúdo final da proposta (modelo + ajustes)", () => {
  it("sem ajuste: usa as cláusulas ligadas por padrão, na ordem do modelo", () => {
    const doc = docWith([clause("a"), clause("b", { isEnabledByDefault: false }), clause("c")]);
    const content = resolveDocumentContent(doc.template, null);
    expect(content.clauses.map((c) => c.id)).toEqual(["a", "c"]);
    expect(content.hasOverride).toBe(false);
    expect(content.intro).toBe("Abertura");
  });

  it("ajuste liga, desliga, edita e reordena cláusulas e marca o que mudou", () => {
    const doc = docWith([clause("a"), clause("b"), clause("c", { isEnabledByDefault: false })]);
    const override: ProposalDocumentOverrideDto = {
      intro: "Abertura nova",
      anatelNotice: null,
      closing: null,
      updatedAt: null,
      updatedByName: "",
      clauses: [
        { id: "c", title: "Título c", text: "Texto c", enabled: true, isCustom: false },
        { id: "a", title: "Título a", text: "Texto a EDITADO", enabled: true, isCustom: false },
        { id: "b", title: "Título b", text: "Texto b", enabled: false, isCustom: false },
        { id: "x", title: "Nova", text: "Só aqui", enabled: true, isCustom: true },
      ],
    };
    const content = resolveDocumentContent(doc.template, override);
    expect(content.clauses.map((c) => c.id)).toEqual(["c", "a", "x"]);
    expect(content.clauses.find((c) => c.id === "a")?.isEdited).toBe(true);
    expect(content.clauses.find((c) => c.id === "x")?.isCustom).toBe(true);
    expect(content.intro).toBe("Abertura nova");
    expect(content.closing).toBe("Fim");
    expect(content.hasOverride).toBe(true);
  });

  it("modelo antigo sem cláusulas não quebra", () => {
    const doc = docWith([]);
    expect(resolveDocumentContent(doc.template, null).clauses).toEqual([]);
  });
});

describe("rascunho do editor do comercial", () => {
  const doc = docWith([clause("a"), clause("b", { isRequired: true })]);

  it("começa igual ao que a proposta imprime e não está sujo", () => {
    const draft = draftFromDocument(doc);
    expect(draft.clauses).toEqual(defaultOverrideClauses(doc.template.texts.clauses));
    expect(isDraftDirty(doc, draft)).toBe(false);
  });

  it("detecta alteração e manda nulo para o que continua igual ao modelo", () => {
    const draft = draftFromDocument(doc);
    draft.intro = "Outra abertura";
    draft.clauses[0].enabled = false;
    expect(isDraftDirty(doc, draft)).toBe(true);
    const payload = draftToPayload(draft, doc.template);
    expect(payload.intro).toBe("Outra abertura");
    expect(payload.closing).toBeNull();
    expect(payload.anatelNotice).toBeNull();
    expect(payload.clauses?.[0].enabled).toBe(false);
  });

  it("avisa campo inexistente, texto vazio e limites, ignorando cláusula desligada", () => {
    const draft = draftFromDocument(doc);
    draft.clauses[0] = { ...draft.clauses[0], text: "", enabled: true };
    draft.clauses[1] = { ...draft.clauses[1], text: "usa {nada}", enabled: true };
    const issues = listDraftIssues(draft, ["cliente"]);
    expect(issues.some((i) => i.includes("o texto é obrigatório"))).toBe(true);
    expect(issues.some((i) => i.includes("{nada}"))).toBe(true);
    draft.clauses[0].enabled = false;
    expect(listDraftIssues(draft, ["cliente"]).some((i) => i.includes("obrigatório"))).toBe(false);
  });
});

describe("ajuste dos textos na criação e na revisão da proposta", () => {
  const texts = {
    intro: "Abertura",
    anatelNotice: "Aviso",
    closing: "Fim",
    clauses: [clause("a"), clause("b", { isRequired: true }), clause("c", { isEnabledByDefault: false })],
  };
  const en = { ...texts, intro: "Opening" };

  it("escolhe o conjunto de textos pelo idioma da proposta", () => {
    expect(textsForLanguage({ pt: texts, en }, 1).intro).toBe("Abertura");
    expect(textsForLanguage({ pt: texts, en }, 2).intro).toBe("Opening");
  });

  it("o rascunho do modelo é igual ao modelo, sem ajustes", () => {
    const draft = draftFromTexts(texts);
    expect(isDraftSameAsModel(draft, texts)).toBe(true);
    expect(countDraftChanges(draft, texts)).toBe(0);
    expect(describeDraftChanges(0)).toBe("Padrão do modelo");
  });

  it("parte do ajuste herdado quando há um", () => {
    const draft = draftFromTexts(texts, {
      intro: "Abertura da revisão",
      anatelNotice: null,
      closing: null,
      clauses: [{ id: "a", title: "Título a", text: "Texto a", enabled: false, isCustom: false }],
    });
    expect(draft.intro).toBe("Abertura da revisão");
    expect(draft.closing).toBe("Fim");
    expect(draft.clauses.map((c) => c.id)).toEqual(["a"]);
  });

  it("conta ajustes: textos, cláusulas desligadas, editadas e novas, e ordem", () => {
    const draft = draftFromTexts(texts);
    draft.intro = "Nova abertura";
    draft.closing = " Fim ";
    expect(countDraftChanges(draft, texts)).toBe(1);

    draft.clauses[0] = { ...draft.clauses[0], enabled: false };
    draft.clauses[1] = { ...draft.clauses[1], text: "Texto b editado" };
    draft.clauses[2] = { ...draft.clauses[2], enabled: true };
    draft.clauses.push({ id: "x", title: "Nova", text: "Só aqui", enabled: true, isCustom: true });
    expect(countDraftChanges(draft, texts)).toBe(1 + 4);

    const reordered = draftFromTexts(texts);
    reordered.clauses = [reordered.clauses[1], reordered.clauses[0], reordered.clauses[2]];
    expect(countDraftChanges(reordered, texts)).toBe(1);
    expect(isDraftSameAsModel(reordered, texts)).toBe(false);
  });

  it("descreve o status com singular e plural", () => {
    expect(describeDraftChanges(1)).toBe("1 ajuste");
    expect(describeDraftChanges(3)).toBe("3 ajustes");
  });

  it("espaços nas pontas e quebras de linha do Windows não contam como ajuste", () => {
    const draft = draftFromTexts(texts);
    draft.intro = "  Abertura\r\n";
    expect(isDraftSameAsModel(draft, texts)).toBe(true);
    expect(countDraftChanges(draft, texts)).toBe(0);
  });

  it("compara rascunhos campo a campo", () => {
    const a = draftFromTexts(texts);
    const b = draftFromTexts(texts);
    expect(areDraftsEqual(a, b)).toBe(true);
    b.clauses[0] = { ...b.clauses[0], title: "Outro" };
    expect(areDraftsEqual(a, b)).toBe(false);
    expect(areDraftsEqual(a, { ...a, clauses: a.clauses.slice(1) })).toBe(false);
  });

  describe("o que vai na requisição", () => {
    const model = draftFromTexts(texts);

    it("criação sem mudança não envia nada", () => {
      expect(draftToRequest(draftFromTexts(texts), texts, model)).toBeUndefined();
    });

    it("criação com mudança envia só o que difere do modelo", () => {
      const draft = draftFromTexts(texts);
      draft.intro = "Outra abertura";
      draft.clauses.push({ id: "x", title: "Nova", text: "Só aqui", enabled: true, isCustom: true });
      const request = draftToRequest(draft, texts, model);
      expect(request?.intro).toBe("Outra abertura");
      expect(request?.closing).toBeNull();
      expect(request?.clauses?.at(-1)?.isCustom).toBe(true);
    });

    it("revisão sem mudar o herdado não envia (a API herda)", () => {
      const inherited = draftFromTexts(texts, { intro: "Herdada", anatelNotice: null, closing: null, clauses: null });
      expect(draftToRequest(draftFromTexts(texts, { intro: "Herdada", anatelNotice: null, closing: null, clauses: null }), texts, inherited)).toBeUndefined();
    });

    it("revisão que muda o herdado envia o novo ajuste", () => {
      const inherited = draftFromTexts(texts, { intro: "Herdada", anatelNotice: null, closing: null, clauses: null });
      const draft = { ...inherited, closing: "Fecho novo" };
      expect(draftToRequest(draft, texts, inherited)).toMatchObject({ intro: "Herdada", closing: "Fecho novo" });
    });

    it("revisão que volta ao modelo envia objeto vazio (a API zera o ajuste)", () => {
      const inherited = draftFromTexts(texts, { intro: "Herdada", anatelNotice: null, closing: null, clauses: null });
      expect(draftToRequest(draftFromTexts(texts), texts, inherited)).toEqual({});
    });
  });
});

describe("histórico de versões do modelo", () => {
  const base = {
    legalName: "Lab", tradeName: "", cnpj: "1", stateRegistration: "", address: "", phone: "", email: "", website: "",
    accreditation: "", validityDays: 30, signatories: [] as { name: string; title: string; registration: string }[], logoSha256: "",
    texts: {
      pt: { intro: "i", anatelNotice: "a", closing: "f", clauses: [clause("a"), clause("b")] },
      en: { intro: "i", anatelNotice: "a", closing: "f", clauses: [clause("a")] },
    },
  };

  it("primeira versão", () => {
    expect(summarizeModelChange(null, base)).toEqual(["Versão inicial do modelo"]);
  });

  it("descreve empresa, validade, logo e responsáveis", () => {
    const next = { ...base, legalName: "Lab 2", cnpj: "2", validityDays: 45, logoSha256: "abc", signatories: [{ name: "Ana", title: "", registration: "" }] };
    const lines = summarizeModelChange(base, next);
    expect(lines).toContain("Dados da empresa: razão social, CNPJ");
    expect(lines).toContain("Validade: 30 → 45 dias");
    expect(lines).toContain("Logo adicionada");
    expect(lines).toContain("Responsáveis técnicos alterados");
  });

  it("descreve cláusulas adicionadas, removidas, editadas e reordenadas", () => {
    const next = {
      ...base,
      texts: {
        ...base.texts,
        pt: { ...base.texts.pt, clauses: [clause("b", { text: "mudou" }), clause("a"), clause("n")] },
      },
    };
    const lines = summarizeModelChange(base, next);
    expect(lines).toContain("Cláusula adicionada (português): Título n");
    expect(lines).toContain("Cláusula editada (português): Título b");
    expect(lines).toContain("Ordem das cláusulas (português) alterada");
    const removed = summarizeModelChange(base, { ...base, texts: { ...base.texts, pt: { ...base.texts.pt, clauses: [clause("a")] } } });
    expect(removed).toContain("Cláusula removida (português): Título b");
  });

  it("salvo sem mudanças de conteúdo", () => {
    expect(summarizeModelChange(base, { ...base })).toEqual(["Salvo sem mudanças de conteúdo"]);
  });

  it("descreve a imagem do selo adicionada, trocada e removida", () => {
    const withSeal = { ...base, sealSha256: "aaa", sealImageOnly: false };
    expect(summarizeModelChange(base, withSeal)).toEqual(["Imagem do selo Anatel adicionada"]);
    expect(summarizeModelChange(withSeal, { ...withSeal, sealSha256: "bbb" })).toEqual(["Imagem do selo Anatel trocada"]);
    expect(summarizeModelChange(withSeal, { ...base, sealSha256: "", sealImageOnly: false })).toEqual(["Imagem do selo Anatel removida"]);
  });

  it("descreve a mudança do modo do selo", () => {
    const withSeal = { ...base, sealSha256: "aaa", sealImageOnly: false };
    expect(summarizeModelChange(withSeal, { ...withSeal, sealImageOnly: true })).toEqual(["Modo do selo alterado: só a imagem"]);
    expect(summarizeModelChange({ ...withSeal, sealImageOnly: true }, withSeal)).toEqual(["Modo do selo alterado: imagem e texto"]);
    // Remover a imagem derruba a opção junto: as duas mudanças aparecem.
    expect(summarizeModelChange({ ...withSeal, sealImageOnly: true }, { ...base, sealSha256: "", sealImageOnly: false })).toEqual([
      "Imagem do selo Anatel removida",
      "Modo do selo alterado: imagem e texto",
    ]);
  });

  it("descreve a imagem do selo Inmetro adicionada, trocada e removida", () => {
    const withInmetro = { ...base, inmetroSealSha256: "iii", sealImageOnly: false };
    expect(summarizeModelChange(base, withInmetro)).toEqual(["Imagem do selo Inmetro adicionada"]);
    expect(summarizeModelChange(withInmetro, { ...withInmetro, inmetroSealSha256: "jjj" })).toEqual(["Imagem do selo Inmetro trocada"]);
    expect(summarizeModelChange(withInmetro, { ...base, inmetroSealSha256: "", sealImageOnly: false })).toEqual(["Imagem do selo Inmetro removida"]);
    // Os dois selos mudam de uma vez: uma frase para cada.
    expect(summarizeModelChange(base, { ...base, sealSha256: "aaa", inmetroSealSha256: "iii" })).toEqual([
      "Imagem do selo Anatel adicionada",
      "Imagem do selo Inmetro adicionada",
    ]);
  });

  it("remover a última imagem de selo derruba a opção junto, também no Inmetro", () => {
    const only = { ...base, inmetroSealSha256: "iii", sealImageOnly: true };
    expect(summarizeModelChange(only, { ...base, inmetroSealSha256: "", sealImageOnly: false })).toEqual([
      "Imagem do selo Inmetro removida",
      "Modo do selo alterado: imagem e texto",
    ]);
  });

  it("versões antigas, sem campos do selo, não geram frases sobre o selo", () => {
    // `base` não tem sealSha256 nem sealImageOnly, como os snapshots gravados antes do selo.
    expect(summarizeModelChange(base, { ...base, sealSha256: "", inmetroSealSha256: "", sealImageOnly: false })).toEqual(["Salvo sem mudanças de conteúdo"]);
    expect(summarizeModelChange({ ...base, legalName: "Outro" }, base)).toEqual(["Dados da empresa: razão social"]);
  });
});

describe("imagem do selo no documento", () => {
  const SEAL = "data:image/png;base64,AAAA";
  const INMETRO = "data:image/png;base64,BBBB";
  const NONE = { image: "", inmetroImage: "", imageOnly: false, inmetroImageOnly: false };

  it("só aparece quando a proposta inclui o Selo Anatel (3)", () => {
    expect(resolveSealDisplay({ sealDataUrl: SEAL, sealImageOnly: false }, [1, 3, 4])).toEqual({ ...NONE, image: SEAL });
    expect(resolveSealDisplay({ sealDataUrl: SEAL, sealImageOnly: false }, [1, 4])).toEqual(NONE);
    expect(resolveSealDisplay({ sealDataUrl: SEAL, sealImageOnly: false }, [])).toEqual(NONE);
  });

  it("só a imagem exige imagem e selo na proposta; sem imagem a opção é ignorada", () => {
    expect(resolveSealDisplay({ sealDataUrl: SEAL, sealImageOnly: true }, [3])).toEqual({ ...NONE, image: SEAL, imageOnly: true });
    expect(resolveSealDisplay({ sealDataUrl: "", sealImageOnly: true }, [3])).toEqual(NONE);
    expect(resolveSealDisplay({ sealDataUrl: SEAL, sealImageOnly: true }, [4])).toEqual(NONE);
  });

  it("documento congelado antes do selo (sem os campos) segue como sempre", () => {
    const old = {} as Parameters<typeof resolveSealDisplay>[0];
    expect(resolveSealDisplay(old, [3])).toEqual(NONE);
    expect(resolveSealDisplay(old, [3, 5])).toEqual(NONE);
  });

  it("o exemplo do modelo carrega a imagem e a opção", () => {
    const doc = buildSampleDocument({ ...template, sealDataUrl: SEAL, sealImageOnly: true }, { language: 1, withAnatel: true });
    expect(doc.template.sealDataUrl).toBe(SEAL);
    expect(doc.template.sealImageOnly).toBe(true);
    expect(resolveSealDisplay(doc.template, doc.proposal.deliverables)).toEqual({ ...NONE, image: SEAL, imageOnly: true });
    const withoutSeal = buildSampleDocument({ ...template, sealDataUrl: SEAL }, { language: 1, withAnatel: false });
    expect(resolveSealDisplay(withoutSeal.template, withoutSeal.proposal.deliverables).image).toBe("");
  });

  describe("Selo Inmetro (5) e os dois selos juntos", () => {
    const show = (anatelImg: string, inmetroImg: string, only: boolean, included: number[]) =>
      resolveSealDisplay({ sealDataUrl: anatelImg, inmetroSealDataUrl: inmetroImg, sealImageOnly: only }, included);

    it("nenhum selo na proposta: nenhuma imagem, com ou sem a opção", () => {
      expect(show(SEAL, INMETRO, false, [1])).toEqual(NONE);
      expect(show(SEAL, INMETRO, true, [1, 4])).toEqual(NONE);
    });

    it("só Anatel: a imagem do Inmetro não aparece e o aviso só some com a imagem do Anatel", () => {
      expect(show(SEAL, INMETRO, false, [3])).toEqual({ ...NONE, image: SEAL });
      expect(show(SEAL, INMETRO, true, [3])).toEqual({ ...NONE, image: SEAL, imageOnly: true });
      expect(show("", INMETRO, true, [3])).toEqual(NONE);
    });

    it("só Inmetro: a imagem aparece, mas a opção nunca esconde o aviso da homologação Anatel", () => {
      expect(show(SEAL, INMETRO, false, [5])).toEqual({ ...NONE, inmetroImage: INMETRO });
      const only = show(SEAL, INMETRO, true, [5]);
      expect(only).toEqual({ ...NONE, inmetroImage: INMETRO, inmetroImageOnly: true });
      expect(only.imageOnly).toBe(false);
      // Sem imagem do Inmetro, a opção é ignorada para essa linha.
      expect(show(SEAL, "", true, [5])).toEqual(NONE);
    });

    it("só Inmetro com certificado Anatel (4): o aviso Anatel continua valendo", () => {
      const display = show(SEAL, INMETRO, true, [4, 5]);
      expect(display.imageOnly).toBe(false);
      expect(display.inmetroImageOnly).toBe(true);
    });

    it("os dois selos: cada linha segue a opção na sua própria imagem", () => {
      expect(show(SEAL, INMETRO, false, [3, 5])).toEqual({ ...NONE, image: SEAL, inmetroImage: INMETRO });
      expect(show(SEAL, INMETRO, true, [3, 5])).toEqual({ image: SEAL, inmetroImage: INMETRO, imageOnly: true, inmetroImageOnly: true });
      // Só o Inmetro tem imagem: a linha do Anatel sai com texto e o aviso permanece.
      expect(show("", INMETRO, true, [3, 5])).toEqual({ ...NONE, inmetroImage: INMETRO, inmetroImageOnly: true });
      // Só o Anatel tem imagem.
      expect(show(SEAL, "", true, [3, 5])).toEqual({ ...NONE, image: SEAL, imageOnly: true });
      expect(show("", "", true, [3, 5])).toEqual(NONE);
    });

    it("congelado antes do selo Inmetro (sem os campos): Anatel normal, Inmetro sem imagem", () => {
      const old = { sealDataUrl: SEAL, sealImageOnly: true } as Parameters<typeof resolveSealDisplay>[0];
      expect(resolveSealDisplay(old, [3, 5])).toEqual({ ...NONE, image: SEAL, imageOnly: true });
    });

    it("o exemplo do modelo carrega a imagem do Inmetro e o entregável 5", () => {
      const doc = buildSampleDocument(
        { ...template, sealDataUrl: SEAL, inmetroSealDataUrl: INMETRO, sealImageOnly: true },
        { language: 1, withAnatel: false, withInmetro: true },
      );
      expect(doc.proposal.deliverables).toEqual([1, 5]);
      expect(resolveSealDisplay(doc.template, doc.proposal.deliverables)).toEqual({ ...NONE, inmetroImage: INMETRO, inmetroImageOnly: true });
      expect(buildSampleDocument(template, { language: 1, withAnatel: true, withInmetro: true }).proposal.deliverables).toEqual([1, 3, 4, 5]);
      expect(buildSampleDocument(template, { language: 1, withAnatel: true }).proposal.deliverables).toEqual([1, 3, 4]);
    });
  });
});

describe("logo", () => {
  it("cabe na caixa sem distorcer nem ampliar", () => {
    expect(fitWithin(1200, 400, 600, 200)).toEqual({ width: 600, height: 200 });
    expect(fitWithin(300, 100, 600, 200)).toEqual({ width: 300, height: 100 });
    expect(fitWithin(1000, 1000, 600, 200)).toEqual({ width: 200, height: 200 });
    expect(fitWithin(0, 10, 600, 200)).toEqual({ width: 0, height: 0 });
  });

  it("o selo cabe numa caixa quase quadrada de 400x400", () => {
    expect([SEAL_MAX_WIDTH, SEAL_MAX_HEIGHT]).toEqual([400, 400]);
    expect(fitWithin(1000, 1000, SEAL_MAX_WIDTH, SEAL_MAX_HEIGHT)).toEqual({ width: 400, height: 400 });
    expect(fitWithin(800, 400, SEAL_MAX_WIDTH, SEAL_MAX_HEIGHT)).toEqual({ width: 400, height: 200 });
    expect(fitWithin(120, 100, SEAL_MAX_WIDTH, SEAL_MAX_HEIGHT)).toEqual({ width: 120, height: 100 });
  });

  it("só PNG e JPG", () => {
    expect(isAcceptedLogoType("image/png")).toBe(true);
    expect(isAcceptedLogoType("image/jpeg")).toBe(true);
    expect(isAcceptedLogoType("image/svg+xml")).toBe(false);
    expect(isAcceptedLogoType("image/gif")).toBe(false);
  });
});

describe("lista de cláusulas", () => {
  it("move para cima e para baixo sem passar dos limites", () => {
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    const list = ["a", "b"];
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 1, 1)).toBe(list);
  });
});

describe("links antigos com hash", () => {
  it("converte /#/rota em /rota", () => {
    expect(legacyHashToPath("#/p/abc.def")).toBe("/p/abc.def");
    expect(legacyHashToPath("#/admin/propostas?x=1")).toBe("/admin/propostas?x=1");
  });

  it("ignora hash que não é rota", () => {
    expect(legacyHashToPath("")).toBeNull();
    expect(legacyHashToPath("#secao")).toBeNull();
  });
});
