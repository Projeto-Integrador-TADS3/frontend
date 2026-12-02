import { describe, expect, it } from "vitest";
import type { ProposalDto, ServiceDto } from "@/lib/catalog";
import { draftTotal, draftTotalsByType, listDraftItemIssues, type DraftProposalItem } from "@/lib/proposal-draft";
import {
  buildPaymentTermsPreview,
  computeDiscount,
  createDetailsDraft,
  detailsDraftFromProposal,
  detailsDraftToPayload,
  discountError,
  listDetailsIssues,
  parseDecimal,
  prefillFromLastProposal,
  undoPrefill,
  validateDetailsDraft,
} from "@/lib/proposal-details-draft";

const NOW = new Date(2026, 10, 13, 10, 0, 0);

const proposal = (overrides: Partial<ProposalDto> = {}): ProposalDto =>
  ({
    id: "p1",
    userId: "u1",
    laboratoryId: "lab1",
    requestedAt: "2026-11-10",
    language: 2,
    resultLanguage: 1,
    certificationBody: {
      id: "ocd1",
      name: "OCD",
      type: 1,
      contactName: "Rui",
      contactEmail: "rui@ocd.com",
      contactPhone: "1",
      reference: "REQ-1",
    },
    deliverables: [1, 3],
    discountType: 1,
    discountValue: 10,
    paymentMethod: 3,
    installments: 3,
    paymentNotes: "boleto",
    items: [],
    events: [],
    ...overrides,
  }) as ProposalDto;

describe("createDetailsDraft", () => {
  it("usa hoje, português e a condição do cadastro quando existe", () => {
    const draft = createDetailsDraft("28 DDL", NOW);
    expect(draft.requestedAt).toBe("2026-11-13");
    expect(draft.language).toBe(1);
    expect(draft.paymentMethod).toBe(1);
    expect(createDetailsDraft("", NOW).paymentMethod).toBe(2);
  });
});

describe("detailsDraftFromProposal", () => {
  it("copia tudo da revisão atual", () => {
    const draft = detailsDraftFromProposal(proposal());
    expect(draft).toMatchObject({
      laboratoryId: "lab1",
      language: 2,
      resultLanguage: 1,
      hasCertificationBody: true,
      certificationBodyReference: "REQ-1",
      deliverables: [1, 3],
      discountValue: "10",
      paymentMethod: 3,
      installments: "3",
    });
  });

  it("idioma do resultado igual ao da proposta vira null (segue a proposta)", () => {
    expect(detailsDraftFromProposal(proposal({ resultLanguage: 2 })).resultLanguage).toBeNull();
  });

  it("proposta antiga sem campos novos", () => {
    const draft = detailsDraftFromProposal(
      proposal({ laboratoryId: null, requestedAt: null, certificationBody: null, deliverables: undefined, paymentMethod: null, discountValue: 0 }),
    );
    expect(draft.requestedAt).toBe("");
    expect(draft.hasCertificationBody).toBe(false);
    expect(draft.paymentMethod).toBe(2);
    expect(draft.discountValue).toBe("");
  });
});

describe("prefillFromLastProposal", () => {
  const base = createDetailsDraft("", NOW);

  it("repete laboratório, organismo, entregáveis e pagamento, mas não desconto nem referência", () => {
    const draft = prefillFromLastProposal(base, proposal(), {
      clientDefaultTerms: "",
      activeLaboratoryIds: ["lab1"],
      activeBodyIds: ["ocd1"],
    });
    expect(draft.laboratoryId).toBe("lab1");
    expect(draft.certificationBodyId).toBe("ocd1");
    expect(draft.certificationBodyReference).toBe("");
    expect(draft.deliverables).toEqual([1, 3]);
    expect(draft.paymentMethod).toBe(3);
    expect(draft.discountValue).toBe("");
    expect(draft.requestedAt).toBe("2026-11-13");
  });

  it("ignora laboratório/organismo inativos e cai para à vista sem condição no cadastro", () => {
    const draft = prefillFromLastProposal(base, proposal({ paymentMethod: 1 }), {
      clientDefaultTerms: "",
      activeLaboratoryIds: [],
      activeBodyIds: [],
    });
    expect(draft.laboratoryId).toBe("");
    expect(draft.hasCertificationBody).toBe(false);
    expect(draft.paymentMethod).toBe(2);
  });
});

describe("computeDiscount", () => {
  it("percentual arredonda em 2 casas", () => {
    expect(computeDiscount(333.33, 1, "10")).toMatchObject({ amount: 33.33, finalPrice: 300 });
  });

  it("valor é limitado ao total e aceita vírgula", () => {
    expect(computeDiscount(100, 2, "1.000,50")).toMatchObject({ amount: 100, finalPrice: 0 });
    expect(computeDiscount(100, 2, "12,5")).toMatchObject({ amount: 12.5, finalPrice: 87.5 });
  });

  it("sem total não calcula", () => {
    expect(computeDiscount(null, 1, "10")).toBeNull();
  });
});

describe("parseDecimal", () => {
  it.each([
    ["", 0],
    ["10", 10],
    ["10.5", 10.5],
    ["10,5", 10.5],
    ["1.234,56", 1234.56],
    ["1.500", 1500],
    ["1.234.567", 1234567],
    ["10.50", 10.5],
    [" 2 000 ", 2000],
  ])("%s → %s", (input, expected) => expect(parseDecimal(input)).toBe(expected));

  it("texto inválido vira NaN", () => expect(parseDecimal("abc")).toBeNaN());
});

describe("buildPaymentTermsPreview", () => {
  it("monta o mesmo texto do backend", () => {
    expect(buildPaymentTermsPreview({ paymentMethod: 1, installments: "", paymentNotes: "" }, " 28 DDL ")).toBe("28 DDL");
    expect(buildPaymentTermsPreview({ paymentMethod: 2, installments: "", paymentNotes: "pix" })).toBe("À vista · pix");
    expect(buildPaymentTermsPreview({ paymentMethod: 3, installments: "3", paymentNotes: "" })).toBe("Parcelado em 3 vezes");
    expect(buildPaymentTermsPreview({ paymentMethod: 3, installments: "1", paymentNotes: "" })).toBeNull();
  });
});

describe("validateDetailsDraft", () => {
  const valid = createDetailsDraft("", NOW);
  const context = { total: 300, activeLaboratories: 1, clientDefaultTerms: "", now: NOW };

  it("aceita o rascunho padrão", () => expect(validateDetailsDraft(valid, context)).toBeNull());

  it.each([
    [{ requestedAt: "2026-11-14" }, "futura"],
    [{ hasCertificationBody: true }, "organismo"],
    [{ discountValue: "101" }, "100%"],
    [{ discountType: 2, discountValue: "301" }, "maior que o valor total"],
    [{ paymentMethod: 1 }, "condição de pagamento padrão"],
    [{ paymentMethod: 3, installments: "30" }, "parcelas"],
  ])("rejeita %o", (patch, message) => {
    expect(validateDetailsDraft({ ...valid, ...patch }, context)).toContain(message);
  });

  it("laboratório só é obrigatório com mais de um ativo", () => {
    expect(validateDetailsDraft(valid, { ...context, activeLaboratories: 2 })).toContain("laboratório");
  });

  it("revisão de proposta antiga pode ficar sem data da solicitação", () => {
    expect(validateDetailsDraft({ ...valid, requestedAt: "" }, { ...context, allowEmptyRequestedAt: true })).toBeNull();
  });
});

describe("detailsDraftToPayload", () => {
  it("organismo desligado vira null e responsável só vai para Admin", () => {
    const draft = { ...createDetailsDraft("", NOW), userId: "u9", deliverables: [3, 1] };
    expect(detailsDraftToPayload(draft, { isAdmin: false })).toMatchObject({
      userId: undefined,
      certificationBody: null,
      deliverables: [1, 3],
      resultLanguage: 1,
      installments: undefined,
    });
    expect(detailsDraftToPayload(draft, { isAdmin: true }).userId).toBe("u9");
  });
});

describe("draftTotalsByType", () => {
  const services = new Map<string, ServiceDto>([
    ["s1", { id: "s1", equipmentId: "e", equipmentName: "", isAccredited: false, technologyId: null, technologyName: "", label: "", engineerHours: 0, technicianHours: 0, price: 100, deadlineDays: 1, type: 1 }],
    ["s2", { id: "s2", equipmentId: "e", equipmentName: "", isAccredited: false, technologyId: null, technologyName: "", label: "", engineerHours: 0, technicianHours: 0, price: 50, deadlineDays: 1, type: "Externo" }],
  ]);
  const item = (serviceIds: string[], equipmentQuantity = "2"): DraftProposalItem => ({
    key: "k",
    equipmentId: "e",
    technologyId: "t",
    equipmentQuantity,
    sampleQuantity: "0",
    serviceIds,
  });

  it("separa interno e subcontratado", () => {
    expect(draftTotalsByType([item(["s1", "s2"])], services)).toEqual({ internal: 200, subcontracted: 100 });
  });

  it("null quando falta preço", () => {
    expect(draftTotalsByType([item(["s3"])], services)).toBeNull();
  });
});

describe("discountError", () => {
  it("aponta o erro no próprio campo", () => {
    expect(discountError({ discountType: 1, discountValue: "101" }, 300)).toContain("100%");
    expect(discountError({ discountType: 2, discountValue: "1.500" }, 300)).toContain("maior que o valor total");
    expect(discountError({ discountType: 2, discountValue: "abc" }, 300)).toContain("válido");
    expect(discountError({ discountType: 2, discountValue: "300" }, 300)).toBeNull();
  });
});

describe("listDetailsIssues", () => {
  it("lista todas as pendências, não só a primeira", () => {
    const draft = { ...createDetailsDraft("", NOW), requestedAt: "", hasCertificationBody: true, paymentMethod: 3 };
    const issues = listDetailsIssues(draft, { total: 100, activeLaboratories: 2, clientDefaultTerms: "", now: NOW });
    expect(issues).toHaveLength(4);
  });
});

describe("listDraftItemIssues", () => {
  it("uma pendência por item incompleto", () => {
    const items: DraftProposalItem[] = [
      { key: "a", equipmentId: "", technologyId: "", equipmentQuantity: "1", sampleQuantity: "0", serviceIds: [] },
      { key: "b", equipmentId: "e", technologyId: "", equipmentQuantity: "1", sampleQuantity: "0", serviceIds: [] },
    ];
    expect(listDraftItemIssues(items)).toEqual(["Item 1: selecione o equipamento.", "Item 2: selecione a tecnologia."]);
    expect(listDraftItemIssues([])).toHaveLength(1);
  });
});

describe("undoPrefill", () => {
  it("volta só o que o preenchimento mudou e a pessoa não editou depois", () => {
    const before = createDetailsDraft("", NOW);
    const applied = prefillFromLastProposal(before, proposal(), {
      clientDefaultTerms: "",
      activeLaboratoryIds: ["lab1"],
      activeBodyIds: ["ocd1"],
    });
    const edited = { ...applied, deliverables: [2], discountValue: "5" };
    const undone = undoPrefill(edited, before, applied);
    expect(undone.deliverables).toEqual([2]);
    expect(undone.discountValue).toBe("5");
    expect(undone.laboratoryId).toBe(before.laboratoryId);
    expect(undone.hasCertificationBody).toBe(false);
    expect(undone.paymentMethod).toBe(before.paymentMethod);
  });
});

describe("draftTotal", () => {
  const services = new Map<string, ServiceDto>([
    ["s1", { id: "s1", equipmentId: "e", equipmentName: "", isAccredited: false, technologyId: null, technologyName: "", label: "", engineerHours: 0, technicianHours: 0, price: 100, deadlineDays: 1, type: 1 }],
  ]);
  const item = (serviceIds: string[]): DraftProposalItem => ({
    key: "k",
    equipmentId: "e",
    technologyId: "t",
    equipmentQuantity: "3",
    sampleQuantity: "0",
    serviceIds,
  });
  it("soma os subtotais ou devolve null", () => {
    expect(draftTotal([item(["s1"]), item(["s1"])], services)).toBe(600);
    expect(draftTotal([item(["x"])], services)).toBeNull();
  });
});
