import { describe, expect, it } from "vitest";
import {
  SERVICE_CLASSIFICATION as C,
  getClassificationLabel,
  isCompatible,
  resolveProposalClassification,
} from "@/lib/natel";

describe("selo NATEL", () => {
  it("resolve a classificação da proposta", () => {
    expect(resolveProposalClassification([])).toBeNull();
    expect(resolveProposalClassification([{ classification: null }])).toBeNull();
    expect(resolveProposalClassification([{ classification: C.Rastreavel }, { classification: null }])).toBe(C.Rastreavel);
    expect(resolveProposalClassification([{ classification: C.Acreditado }, { classification: C.Acreditado }])).toBe(C.Acreditado);
    expect(resolveProposalClassification([{ classification: C.Rastreavel }, { classification: C.Acreditado }])).toBe("mixed");
  });

  it("bloqueia só a mistura de Rastreável com Acreditado", () => {
    expect(isCompatible({ classification: C.Acreditado }, C.Rastreavel)).toBe(false);
    expect(isCompatible({ classification: C.Rastreavel }, C.Rastreavel)).toBe(true);
    expect(isCompatible({ classification: null }, C.Rastreavel)).toBe(true);
    expect(isCompatible({ classification: C.Acreditado }, null)).toBe(true);
  });

  it("rotula as classificações", () => {
    expect(getClassificationLabel(1)).toBe("Rastreável");
    expect(getClassificationLabel("2")).toBe("Acreditado");
    expect(getClassificationLabel(null)).toBe("");
  });
});
