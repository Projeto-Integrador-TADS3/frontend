import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/catalog";
import {
  describeApiError,
  detailsIssueTarget,
  firstIssueTarget,
  MAX_TOAST_ISSUES,
  summarizeIssues,
  toIssues,
} from "@/lib/proposal-form-feedback";

describe("resumo das pendências no aviso", () => {
  it("mostra tudo quando cabe", () => {
    expect(summarizeIssues(["a", "b"])).toEqual({ shown: ["a", "b"], hidden: 0 });
    expect(summarizeIssues([])).toEqual({ shown: [], hidden: 0 });
  });

  it("limita a 4 linhas e conta o resto", () => {
    const issues = ["1", "2", "3", "4", "5", "6"];
    expect(MAX_TOAST_ISSUES).toBe(4);
    expect(summarizeIssues(issues)).toEqual({ shown: ["1", "2", "3", "4"], hidden: 2 });
  });

  it("exatamente no limite não esconde nada", () => {
    expect(summarizeIssues(["1", "2", "3", "4"]).hidden).toBe(0);
  });
});

describe("campo a focar", () => {
  it("identifica o campo da pendência pela mensagem", () => {
    expect(detailsIssueTarget("Informe a data da solicitação.")).toBe("requestedAt");
    expect(detailsIssueTarget("A data da solicitação não pode ser futura.")).toBe("requestedAt");
    expect(detailsIssueTarget("Selecione o laboratório.")).toBe("laboratoryId");
    expect(detailsIssueTarget("Selecione o organismo certificador ou desligue a opção.")).toBe("cbReference");
    expect(detailsIssueTarget("O desconto não pode passar de 100%.")).toBe("discountValue");
    expect(detailsIssueTarget("Informe o número de parcelas (de 2 a 24).")).toBe("installments");
    expect(detailsIssueTarget("Mensagem desconhecida")).toBeNull();
  });

  it("usa o campo da primeira pendência que o identifica", () => {
    const issues = [...toIssues(["sem campo"], () => null), ...toIssues(["a", "b"], "campo-x"), ...toIssues(["c"], "campo-y")];
    expect(firstIssueTarget(issues)).toBe("campo-x");
    expect(firstIssueTarget(toIssues(["x"], () => undefined))).toBeUndefined();
    expect(firstIssueTarget([])).toBeUndefined();
  });
});

describe("erro da API no aviso", () => {
  it("mensagem simples vira a descrição, com o título padrão", () => {
    expect(describeApiError(new Error("Cliente não encontrado"), "Não foi possível criar a proposta.")).toEqual({
      title: "Não foi possível criar a proposta.",
      lines: ["Cliente não encontrado"],
    });
  });

  it("mensagens por campo viram as linhas, com a mensagem geral no título", () => {
    const error = new ApiError('Dados inválidos no campo "items".', ["Campo obrigatório.", "Valor inválido."]);
    expect(describeApiError(error, "Falhou")).toEqual({
      title: 'Dados inválidos no campo "items".',
      lines: ["Campo obrigatório.", "Valor inválido."],
    });
  });

  it("erro da API sem campos usa a mensagem; erro desconhecido, só o título", () => {
    expect(describeApiError(new ApiError("Proposta aprovada não pode ser revisada."), "Falhou").lines).toEqual([
      "Proposta aprovada não pode ser revisada.",
    ]);
    expect(describeApiError("estranho", "Falhou")).toEqual({ title: "Falhou", lines: [] });
  });
});
