import type { DocumentCompanyFields, DocumentSignatoryDto, DocumentTextSetDto, ProposalDocumentDto } from "@/lib/catalog";

export interface SampleTemplateInput extends DocumentCompanyFields {
  logoDataUrl: string;
  sealDataUrl?: string;
  inmetroSealDataUrl?: string;
  sealImageOnly?: boolean;
  texts: DocumentTextSetDto;
  signatories: DocumentSignatoryDto[];
}

/** Proposta de exemplo para o Admin ver como o modelo fica no papel, sem precisar de uma proposta real. */
export const buildSampleDocument = (
  template: SampleTemplateInput,
  options: { language: 1 | 2; withAnatel: boolean; withInmetro?: boolean },
): ProposalDocumentDto => {
  const en = options.language === 2;
  const deliverables = [1, ...(options.withAnatel ? [3, 4] : []), ...(options.withInmetro ? [5] : [])];
  const createdAt = "2026-11-16T15:00:00.000Z";
  const validUntil = new Date(`2026-11-16T12:00:00`);
  validUntil.setDate(validUntil.getDate() + template.validityDays);

  return {
    proposalId: "sample",
    isFrozen: false,
    frozenAt: null,
    isConfigured: true,
    override: null,
    validUntil: validUntil.toISOString().slice(0, 10),
    generatedCount: 0,
    lastGeneratedAt: null,
    lastGeneratedBy: "",
    canRefresh: false,
    isShared: false,
    allowedTokens: [],
    templateChangedSinceFrozen: false,
    // Sem dados da empresa, o exemplo mostra um nome de mentira em vez de buracos no texto.
    template: {
      ...template,
      logoSha256: "",
      sealSha256: "",
      sealDataUrl: template.sealDataUrl ?? "",
      inmetroSealSha256: "",
      inmetroSealDataUrl: template.inmetroSealDataUrl ?? "",
      sealImageOnly: template.sealImageOnly ?? false,
      legalName: template.legalName.trim() || "Nome da sua empresa",
    },
    proposal: {
      displayCode: "V26-0042-SERV Rev.00",
      isCurrentRevision: true,
      status: 1,
      stage: 1,
      createdAt,
      approvedAt: null,
      linkExpiresAt: createdAt,
      canDecide: false,
      issuedBy: "Ana Comercial",
      issuedByEmail: "comercial@empresa.com.br",
      revision: 0,
      maxDeadlineDays: 15,
      notes: en ? "Access to the site must be arranged with the maintenance supervisor." : "O acesso ao local deve ser combinado com o responsável pela manutenção.",
      client: {
        name: "Telecom Exemplo Indústria e Comércio Ltda",
        tradeName: "Telecom Exemplo",
        cnpj: "12.345.678/0001-90",
        stateRegistration: "123.456.789.110",
        municipalRegistration: "",
        email: "contato@telecomexemplo.com.br",
        phone: "(11) 4000-0000",
        fullAddress: "Av. das Nações, 1500 - Distrito Industrial - Campinas/SP - CEP 13000-000",
        city: "Campinas",
        state: "SP",
        clientVersion: 1,
        contact: { id: null, name: "Marcos Oliveira", email: "marcos@telecomexemplo.com.br", phone: "(11) 99999-0000", role: en ? "Quality manager" : "Gerente de qualidade" },
      },
      totalPrice: 7300,
      discountAmount: 365,
      finalPrice: 6935,
      paymentTermsText: en ? "50% on approval, 50% on delivery" : "50% na aprovação, 50% na entrega",
      totalEquipmentQuantity: 3,
      totalSampleQuantity: 3,
      laboratoryName: en ? "Radio Frequency Laboratory" : "Laboratório de Radiofrequência",
      requestedAt: "2026-11-12",
      language: options.language,
      resultLanguage: options.language,
      deliverables,
      certificationBodyName: "OCD Brasil",
      certificationBodyReference: "REQ-2026/0815",
      items: [
        {
          equipmentName: en ? "Wi-Fi 6 router" : "Roteador Wi-Fi 6",
          equipmentModel: "AX-3000",
          manufacturerName: "Acme Networks",
          requirement: "Ato 14448",
          scope: "<p>Ensaios de radiação e conformidade eletromagnética.</p><ul><li>Potência de saída</li><li>Emissões espúrias</li></ul>",
          technologyName: "Wi-Fi 5 GHz",
          technologyDescription: "",
          equipmentQuantity: 2,
          sampleQuantity: 2,
          subtotal: 5000,
          services: [
            { description: en ? "Radiated emissions test" : "Ensaio de emissões radiadas", deadlineDays: 10, unitPrice: 1800, lineTotal: 3600 },
            { description: en ? "Output power measurement" : "Medição de potência de saída", deadlineDays: 5, unitPrice: 700, lineTotal: 1400 },
          ],
        },
        {
          equipmentName: en ? "Industrial IoT gateway" : "Gateway IoT industrial",
          equipmentModel: "GW-210",
          manufacturerName: "Acme Networks",
          requirement: "Ato 14448",
          scope: "",
          technologyName: "LoRa 915 MHz",
          technologyDescription: "",
          equipmentQuantity: 1,
          sampleQuantity: 1,
          subtotal: 2300,
          services: [
            { description: en ? "Conformity test" : "Ensaio de conformidade", deadlineDays: 15, unitPrice: 2300, lineTotal: 2300 },
          ],
        },
      ],
    },
  };
};
