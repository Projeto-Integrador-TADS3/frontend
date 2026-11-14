import { describe, expect, it } from "vitest";
import {
  describePeriod,
  emptyFilterState,
  hasActiveFilters,
  isProposalSort,
  lastMonths,
  parseFilterState,
  proposalListHref,
  resolvePeriod,
  toApiFilters,
  writeFilterState,
  LIST_FIELDS,
  DASHBOARD_ENGINEERING_FIELDS,
} from "@/lib/proposal-filters";

const params = (query: string) => new URLSearchParams(query);

describe("parseFilterState", () => {
  it("usa o período padrão quando a URL está vazia", () => {
    const state = parseFilterState(params(""), "last-12-months");
    expect(state).toEqual(emptyFilterState("last-12-months"));
  });

  it("lê status e etapa repetidos, sem duplicatas e em ordem", () => {
    const state = parseFilterState(params("status=3&status=1&status=3&stage=2"), "all");
    expect(state.status).toEqual([1, 3]);
    expect(state.stage).toEqual([2]);
  });

  it("ignora valores inválidos vindos da URL", () => {
    const state = parseFilterState(
      params("status=9&status=abc&stage=0&month=13&year=2026&from=2026-13&period=xyz"),
      "all",
    );
    expect(state.status).toEqual([]);
    expect(state.stage).toEqual([]);
    expect(state.period).toBe("month");
    expect(state.month).toBeUndefined();
    expect(state.from).toBeUndefined();
  });

  it("deduz o tipo de período pelos parâmetros de data", () => {
    expect(parseFilterState(params("year=2026&month=11"), "all")).toMatchObject({
      period: "month",
      year: 2026,
      month: 11,
    });
    expect(parseFilterState(params("from=2026-01-01&to=2026-03-31"), "all")).toMatchObject({
      period: "custom",
      from: "2026-01-01",
      to: "2026-03-31",
    });
  });
});

describe("writeFilterState", () => {
  it("faz ida e volta sem perder filtros", () => {
    const original = {
      ...emptyFilterState("all"),
      period: "month" as const,
      year: 2026,
      month: 10,
      clientId: "c-1",
      userId: "u-1",
      status: [1, 2],
      stage: [3],
      search: "atlas",
      includeSuperseded: true,
      laboratoryId: "lab-1",
      certificationBodyId: "ocd-1",
      deliverable: [1, 3],
    };
    const written = writeFilterState(new URLSearchParams(), original, "all");
    expect(parseFilterState(written, "all")).toEqual(original);
  });

  it("preserva parâmetros que não são filtros (ex.: view, sort)", () => {
    const written = writeFilterState(params("view=engineering&sort=client&status=1"), emptyFilterState("all"), "all");
    expect(written.get("view")).toBe("engineering");
    expect(written.get("sort")).toBe("client");
    expect(written.getAll("status")).toEqual([]);
  });

  it("não grava o período quando ele é o padrão da tela", () => {
    const written = writeFilterState(new URLSearchParams(), emptyFilterState("last-12-months"), "last-12-months");
    expect(written.toString()).toBe("");
  });

  it("grava presets relativos pelo nome, para o link continuar relativo", () => {
    const written = writeFilterState(
      new URLSearchParams(),
      { ...emptyFilterState("all"), period: "last-3-months" },
      "all",
    );
    expect(written.get("period")).toBe("last-3-months");
  });
});

describe("filtros da planilha (laboratório, organismo, entregáveis)", () => {
  it("lê entregáveis repetidos, sem duplicatas, ignorando inválidos", () => {
    const state = parseFilterState(params("deliverable=3&deliverable=1&deliverable=3&deliverable=7"), "all");
    expect(state.deliverable).toEqual([1, 3]);
  });

  it("grava entregáveis como chave repetida", () => {
    const written = writeFilterState(
      new URLSearchParams(),
      { ...emptyFilterState("all"), deliverable: [2, 3], laboratoryId: "lab-1" },
      "all",
    );
    expect(written.getAll("deliverable")).toEqual(["2", "3"]);
    expect(written.get("laboratoryId")).toBe("lab-1");
  });

  it("só envia os filtros novos para a listagem", () => {
    const state = {
      ...emptyFilterState("all"),
      laboratoryId: "lab-1",
      certificationBodyId: "ocd-1",
      deliverable: [1],
    };
    expect(toApiFilters(state, LIST_FIELDS)).toMatchObject({
      laboratoryId: "lab-1",
      certificationBodyId: "ocd-1",
      deliverable: [1],
    });
    const engineering = toApiFilters(state, DASHBOARD_ENGINEERING_FIELDS);
    expect(engineering.laboratoryId).toBeUndefined();
    expect(engineering.deliverable).toBeUndefined();
  });

  it("conta os filtros novos como filtro ativo", () => {
    expect(hasActiveFilters({ ...emptyFilterState("all"), deliverable: [3] }, LIST_FIELDS, "all")).toBe(true);
    expect(hasActiveFilters(emptyFilterState("all"), LIST_FIELDS, "all")).toBe(false);
  });
});

describe("resolvePeriod", () => {
  const today = new Date(2026, 10, 5); // 05/11/2026

  it.each([
    ["this-month", { from: "2026-11-01", to: "2026-11-05" }],
    ["last-month", { year: 2026, month: 10 }],
    ["last-3-months", { from: "2026-09-01", to: "2026-11-05" }],
    ["last-12-months", { from: "2025-12-01", to: "2026-11-05" }],
    ["this-year", { from: "2026-01-01", to: "2026-11-05" }],
    ["last-year", { year: 2025 }],
    ["all", {}],
  ] as const)("%s", (period, expected) => {
    expect(resolvePeriod({ period }, today)).toEqual(expected);
  });

  it("mês anterior em janeiro volta para dezembro do ano anterior", () => {
    expect(resolvePeriod({ period: "last-month" }, new Date(2027, 0, 10))).toEqual({ year: 2026, month: 12 });
  });
});

describe("toApiFilters", () => {
  const state = {
    ...emptyFilterState("all"),
    clientId: "c-1",
    userId: "u-1",
    status: [2],
    search: "  atlas  ",
  };

  it("envia só os campos que a tela expõe", () => {
    expect(toApiFilters(state, LIST_FIELDS)).toMatchObject({
      clientId: "c-1",
      userId: "u-1",
      status: [2],
      search: "atlas",
    });
    const engineering = toApiFilters(state, DASHBOARD_ENGINEERING_FIELDS);
    expect(engineering.userId).toBeUndefined();
    expect(engineering.status).toBeUndefined();
    expect(engineering.clientId).toBe("c-1");
  });
});

describe("links e utilitários", () => {
  it("monta o link de drill-down para a lista", () => {
    expect(proposalListHref({ period: "month", year: 2026, month: 11, status: [2] })).toBe(
      "/admin/propostas?year=2026&month=11&status=2",
    );
    expect(proposalListHref({}, { sort: "delivery" })).toBe("/admin/propostas?sort=delivery");
  });

  it("valida chaves de ordenação, com e sem sinal de decrescente", () => {
    expect(isProposalSort("-createdAt")).toBe(true);
    expect(isProposalSort("delivery")).toBe(true);
    expect(isProposalSort("-hacker")).toBe(false);
    expect(isProposalSort(null)).toBe(false);
  });

  it("lista os últimos meses em ordem, cruzando o ano", () => {
    const months = lastMonths(3, new Date(2026, 0, 15));
    expect(months.map((month) => month.key)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });

  it("descreve o período em português", () => {
    expect(describePeriod({ ...emptyFilterState("all"), period: "month", year: 2026, month: 11 })).toBe(
      "Novembro de 2026",
    );
    expect(
      describePeriod({ ...emptyFilterState("all"), period: "custom", from: "2026-01-01", to: "2026-03-31" }),
    ).toBe("01/01/2026 a 31/03/2026");
  });
});
