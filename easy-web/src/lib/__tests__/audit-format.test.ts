import { describe, expect, it } from "vitest";
import {
  AUDIT_STRUCTURED_SUMMARY,
  buildAuditSearchText,
  formatAuditDateTime,
  formatAuditValue,
  getAuditPropertyLabel,
  humanizePropertyName,
  isHiddenAuditProperty,
  parseAuditDate,
} from "@/lib/audit-format";

const SP = "America/Sao_Paulo";

describe("formatAuditDateTime", () => {
  it("lê o formato legado MM/dd/yyyy como UTC e mostra em pt-BR", () => {
    // 12/01/2026 = 1 de dezembro (mês primeiro); São Paulo é UTC-3.
    expect(formatAuditDateTime("12/01/2026 15:51:31", SP)).toBe("01/12/2026 12:51");
    expect(formatAuditDateTime("12/01/2026 15:51:31", "UTC")).toBe("01/12/2026 15:51");
  });

  it("lê ISO-8601 UTC", () => {
    expect(formatAuditDateTime("2026-12-01T15:51:31Z", SP)).toBe("01/12/2026 12:51");
    expect(formatAuditDateTime("2026-12-01T15:51:31.123Z", "UTC")).toBe("01/12/2026 15:51");
  });

  it("respeita deslocamentos explícitos", () => {
    expect(formatAuditDateTime("2026-12-01T15:51:31-03:00", "UTC")).toBe("01/12/2026 18:51");
  });

  it("datas puras não mudam de dia por causa do fuso", () => {
    expect(formatAuditDateTime("2026-12-01", SP)).toBe("01/12/2026");
    expect(formatAuditDateTime("12/01/2026", SP)).toBe("01/12/2026");
  });

  it("converte 12h do formato legado e corrige mês inválido", () => {
    expect(parseAuditDate("1/31/2026 3:05:00 PM")?.date.toISOString()).toBe("2026-01-31T15:05:00.000Z");
    expect(parseAuditDate("31/01/2026")?.date.toISOString()).toBe("2026-01-31T00:00:00.000Z");
  });

  it("devolve o texto original quando não é data", () => {
    expect(formatAuditDateTime("amanhã")).toBe("amanhã");
    expect(parseAuditDate("99/99/2026")).toBeNull();
  });
});

describe("formatAuditValue", () => {
  it("traduz booleanos", () => {
    expect(formatAuditValue("IsDeleted", "True").text).toBe("Sim");
    expect(formatAuditValue("IsDeleted", "False").text).toBe("Não");
  });

  it("traduz enums conhecidos reaproveitando os rótulos do catálogo", () => {
    expect(formatAuditValue("Stage", "EmExecucao").text).toBe("Em execução");
    expect(formatAuditValue("Stage", "AguardandoCliente").text).toBe("Aguardando cliente");
    expect(formatAuditValue("Status", "Reprovada").text).toBe("Reprovada");
    expect(formatAuditValue("Status", "2").text).toBe("Aprovada");
    expect(formatAuditValue("Type", "Externo").text).toBe("Externo");
  });

  it("mostra valor desconhecido como veio", () => {
    expect(formatAuditValue("Status", "Arquivada").text).toBe("Arquivada");
    expect(formatAuditValue("Notes", "texto livre").text).toBe("texto livre");
  });

  it("encurta GUIDs e mantém o completo como dica", () => {
    const id = "3F2504E0-4F89-11D3-9A0C-0305E82C3301";
    const value = formatAuditValue("SupersededByProposalId", id);
    expect(value.text).toBe("#3f2504e0");
    expect(value.full).toBe(id);
    expect(formatAuditValue("ContactId", "00000000-0000-0000-0000-000000000000").kind).toBe("empty");
  });

  it("nunca despeja JSON", () => {
    const blob = `{"title":"x","body":"${"a".repeat(500)}"}`;
    expect(formatAuditValue("DocumentSnapshot", blob)).toEqual({ kind: "structured", text: AUDIT_STRUCTURED_SUMMARY });
    expect(formatAuditValue("Items", "[1,2,3]").kind).toBe("structured");
  });

  it("recolhe texto longo com o completo disponível", () => {
    const long = "palavra ".repeat(60).trim();
    const value = formatAuditValue("Notes", long);
    expect(value.kind).toBe("long");
    expect(value.text.length).toBeLessThan(long.length);
    expect(value.text.endsWith("…")).toBe(true);
    expect(value.full).toBe(long);
  });

  it("trata vazio/nulo", () => {
    expect(formatAuditValue("Notes", null).kind).toBe("empty");
    expect(formatAuditValue("Notes", "  ").kind).toBe("empty");
  });

  it("formata datas dentro de valores", () => {
    expect(formatAuditValue("SharedAt", "2026-12-01T15:51:31Z", SP).text).toBe("01/12/2026 12:51");
    expect(formatAuditValue("SharedAt", "12/01/2026 15:51:31", SP).text).toBe("01/12/2026 12:51");
  });

  it("formata moeda e horas", () => {
    expect(formatAuditValue("FinalPrice", "1500.50").text.replace(/\s/g, " ")).toBe("R$ 1.500,50");
    expect(formatAuditValue("EngineerHours", "12.5").text).toBe("12,5 h");
    expect(formatAuditValue("Revision", "2").text).toBe("2");
  });
});

describe("rótulos de campo", () => {
  it("usa o mapa por entidade", () => {
    expect(getAuditPropertyLabel("Proposal", "SharedAt")).toBe("Link enviado ao cliente");
    expect(getAuditPropertyLabel("Proposal", "SupersededByProposalId")).toBe("Substituída pela proposta");
    expect(getAuditPropertyLabel("ProposalDocumentSettings", "TradeName")).toBe("Nome fantasia");
    expect(getAuditPropertyLabel("ProposalDocumentSettings", "LogoSha256")).toBe("Logo");
    expect(getAuditPropertyLabel("EquipmentPhoto", "IsDeleted")).toBe("Foto excluída");
  });

  it("separa CamelCase quando o campo é desconhecido", () => {
    expect(getAuditPropertyLabel("Proposal", "SomeNewFlagValue")).toBe("Some New Flag Value");
    expect(humanizePropertyName("HTTPStatusCode")).toBe("HTTP Status Code");
  });
});

describe("campos técnicos e busca", () => {
  it("esconde colunas Json e segredos", () => {
    expect(isHiddenAuditProperty("DocumentSnapshotJson")).toBe(true);
    expect(isHiddenAuditProperty("TextsJson")).toBe(true);
    expect(isHiddenAuditProperty("PasswordHash")).toBe(true);
    expect(isHiddenAuditProperty("SharedAt")).toBe(false);
    expect(isHiddenAuditProperty(null)).toBe(false);
  });

  it("busca no texto traduzido", () => {
    const text = buildAuditSearchText(
      {
        entityName: "Proposal",
        propertyName: "Stage",
        oldValue: "EmAnalise",
        newValue: "EmExecucao",
        changedByUserName: "Ana",
        changedAt: "2026-12-01T15:51:31Z",
      },
      "Proposta",
      SP,
    );
    expect(text).toContain("em execução");
    expect(text).toContain("etapa");
    expect(text).toContain("01/12/2026 12:51");
    expect(text).not.toContain("emexecucao");
  });
});
