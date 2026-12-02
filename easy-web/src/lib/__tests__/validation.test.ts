import { describe, expect, it } from "vitest";
import { isValidCnpj, isValidEmail, maskCnpj } from "@/lib/validation";

describe("isValidCnpj", () => {
  it("aceita CNPJ válido com ou sem máscara", () => {
    expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCnpj("11222333000181")).toBe(true);
  });

  it("recusa tamanho errado, dígitos repetidos e dígito verificador errado", () => {
    expect(isValidCnpj("123")).toBe(false);
    expect(isValidCnpj("11111111111111")).toBe(false);
    expect(isValidCnpj("11.222.333/0001-82")).toBe(false);
  });
});

describe("maskCnpj", () => {
  it("formata enquanto digita", () => {
    expect(maskCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(maskCnpj("11222")).toBe("11.222");
    expect(maskCnpj("11.222.333/0001-8199")).toBe("11.222.333/0001-81");
  });
});

describe("isValidEmail", () => {
  it("valida o formato básico", () => {
    expect(isValidEmail("fulano@empresa.com.br")).toBe(true);
    expect(isValidEmail("nao-e-email")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
  });
});
