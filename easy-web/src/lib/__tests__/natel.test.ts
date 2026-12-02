import { describe, expect, it } from "vitest";
import {
  SERVICE_CLASSIFICATION as C,
  classificationOf,
  getClassificationLabel,
  resolveProposalClassification,
} from "@/lib/natel";

describe("selo Anatel", () => {
  it("vem do equipamento acreditado", () => {
    expect(classificationOf({ isAccredited: true })).toBe(C.Acreditado);
    expect(classificationOf({ isAccredited: false })).toBeNull();
  });

  it("a proposta tem selo quando algum serviço é de equipamento acreditado", () => {
    expect(resolveProposalClassification([])).toBeNull();
    expect(resolveProposalClassification([{ isAccredited: false }])).toBeNull();
    expect(resolveProposalClassification([{ isAccredited: false }, { isAccredited: true }])).toBe(C.Acreditado);
  });

  it("rotula as classificações (inclusive as antigas)", () => {
    expect(getClassificationLabel(1)).toBe("Rastreável");
    expect(getClassificationLabel("2")).toBe("Acreditado");
    expect(getClassificationLabel("Acreditado")).toBe("Acreditado");
    expect(getClassificationLabel(null)).toBe("");
  });
});
