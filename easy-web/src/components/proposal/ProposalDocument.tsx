import { Fragment, useLayoutEffect, useRef } from "react";
import { DELIVERABLE_TYPE, type ProposalDocumentDto } from "@/lib/catalog";
import {
  applyTokens,
  buildDeliverablesView,
  buildTokenValues,
  describeSignatory,
  htmlToLines,
  resolveDocumentContent,
  resolveSealDisplay,
  splitParagraphs,
} from "@/lib/proposal-document";
import {
  docLabels,
  docLang,
  formatDocDate,
  formatDocMoney,
  translatePaymentText,
} from "@/lib/proposal-document-labels";
import "./proposal-document.css";

interface ProposalDocumentProps {
  doc: ProposalDocumentDto;
}

const Field = ({ label, children }: { label: string; children?: React.ReactNode }) =>
  children ? (
    <div>
      <p className="doc-field-label">{label}</p>
      <div className="doc-field-value">{children}</div>
    </div>
  ) : null;

// Item de escopo mais alto que isso (em mm) pode quebrar entre páginas; os menores nunca são partidos.
// Sem esse limite, um item longo vira uma "ilha" que empurra tudo e deixa meia página em branco.
const TALL_ITEM_MM = 160;
const MM_TO_PX = 96 / 25.4;

/**
 * Folha A4 da proposta. Usa só o que está congelado na proposta (cliente, itens, valores) e o modelo
 * de texto da empresa. Rótulos fixos seguem o idioma da proposta; textos digitados saem como escritos.
 */
const ProposalDocument = ({ doc }: ProposalDocumentProps) => {
  const proposal = doc.proposal;
  const template = doc.template;
  const lang = docLang(proposal.language);
  const L = docLabels(lang);
  const tokens = buildTokenValues(doc);
  const fill = (text: string) => applyTokens(text, tokens);
  const money = (value: number | null | undefined) => formatDocMoney(value, lang);
  const date = (value: string | null | undefined) => formatDocDate(value, lang);

  const client = proposal.client;
  const contact = client.contact;
  const deliverables = buildDeliverablesView(proposal.deliverables);
  const seal = resolveSealDisplay(template, deliverables.included);
  const discount = proposal.discountAmount ?? 0;
  const finalPrice = proposal.finalPrice ?? proposal.totalPrice;
  const content = resolveDocumentContent(template, doc.override);
  const introParagraphs = splitParagraphs(fill(content.intro));
  const clauses = content.clauses;
  const closingParagraphs = splitParagraphs(fill(content.closing));
  const issuerName = template.legalName || "";
  const issuerLine = [template.cnpj && `${L.cnpj} ${template.cnpj}`, template.stateRegistration && `IE ${template.stateRegistration}`]
    .filter(Boolean)
    .join(" · ");
  const issuerContact = [template.phone && `${L.tel} ${template.phone}`, template.email, template.website]
    .filter(Boolean)
    .join(" · ");
  const resultLanguage = Number(proposal.resultLanguage ?? proposal.language ?? 1);
  const showResultLanguage = deliverables.included.length > 0;
  const signatories = template.signatories ?? [];

  // Marca os itens altos como "podem quebrar". Mede em px (o papel é 96 dpi no CSS), então vale igual na
  // tela e na impressão; roda de novo se o conteúdo mudar.
  const articleRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    articleRef.current?.querySelectorAll<HTMLElement>(".doc-item").forEach((item) => {
      item.classList.toggle("doc-item-tall", item.offsetHeight > TALL_ITEM_MM * MM_TO_PX);
    });
  }, [doc]);

  return (
    <article ref={articleRef} className="proposal-doc" lang={lang === "en" ? "en" : "pt-BR"} data-testid="proposal-document">
      {!proposal.isCurrentRevision && <div className="doc-watermark" aria-hidden="true">{L.superseded}</div>}

      <header className="doc-header">
        <div className="doc-brand">
          {template.logoDataUrl && <img className="doc-logo" src={template.logoDataUrl} alt={issuerName || "Logo"} />}
          <div>
          {issuerName ? (
            <p className="doc-issuer-name">{issuerName}</p>
          ) : (
            <p className="doc-issuer-name doc-placeholder">—</p>
          )}
          <div className="doc-issuer-meta">
            {template.tradeName && template.tradeName !== issuerName && <p>{template.tradeName}</p>}
            {issuerLine && <p>{issuerLine}</p>}
            {template.address && <p>{template.address}</p>}
            {issuerContact && <p>{issuerContact}</p>}
            {template.accreditation && <p>{template.accreditation}</p>}
          </div>
          </div>
        </div>
        <div className="doc-code-box">
          <p className="doc-code-label">{L.proposalNo}</p>
          <p className="doc-code">{proposal.displayCode}</p>
          <p className="doc-issuer-meta">
            {L.issuedOn} {date(proposal.createdAt)}
            <br />
            {L.validUntil} {date(doc.validUntil)}
          </p>
        </div>
      </header>

      <h1 className="doc-title">{L.title}</h1>

      <h2 className="doc-section">{L.client}</h2>
      <div className="doc-grid">
        <Field label={L.client}>
          {client.name}
          {client.tradeName && client.tradeName !== client.name && (
            <span className="doc-muted doc-regular"> ({client.tradeName})</span>
          )}
        </Field>
        <Field label={L.cnpj}>{client.cnpj}</Field>
        <Field label={L.address}>{client.fullAddress}</Field>
        {(client.stateRegistration || client.municipalRegistration) && (
          <Field label={`${L.stateReg} / ${L.municipalReg}`}>
            {[client.stateRegistration, client.municipalRegistration].filter(Boolean).join(" / ")}
          </Field>
        )}
        {contact && (
          <Field label={L.contact}>
            {contact.name}
            {contact.role && <span className="doc-muted doc-regular"> · {contact.role}</span>}
            {(contact.email || contact.phone) && (
              <p className="doc-muted doc-regular doc-small">
                {[contact.email, contact.phone].filter(Boolean).join(" · ")}
              </p>
            )}
          </Field>
        )}
        {proposal.certificationBodyName && (
          <Field label={L.requestedVia}>
            {proposal.certificationBodyName}
            {proposal.certificationBodyReference && (
              <p className="doc-muted doc-regular doc-small">
                {L.reference}: {proposal.certificationBodyReference}
              </p>
            )}
          </Field>
        )}
        <Field label={L.laboratory}>{proposal.laboratoryName}</Field>
        <Field label={L.requestedOn}>{proposal.requestedAt ? date(proposal.requestedAt) : ""}</Field>
      </div>

      {introParagraphs.length > 0 && (
        <div className="doc-block">
          {introParagraphs.map((paragraph, index) => (
            <p key={index} className="doc-paragraph">
              {paragraph}
            </p>
          ))}
        </div>
      )}

      <h2 className="doc-section">{L.scope}</h2>
      {proposal.items.map((item, index) => {
        const scopeLines = htmlToLines(item.scope);
        // A descrição da tecnologia vem do editor de texto formatado (HTML), como o escopo.
        const technologyLines = htmlToLines(item.technologyDescription);
        return (
          <section key={index} className="doc-item">
            <div className="doc-item-head">
              <div>
                <p className="doc-item-title">
                  {index + 1}. {item.equipmentName}
                  {item.equipmentModel && <span className="doc-muted doc-regular"> · {item.equipmentModel}</span>}
                </p>
                <p className="doc-muted doc-xsmall">
                  {[
                    item.manufacturerName && `${L.manufacturer}: ${item.manufacturerName}`,
                    item.technologyName && `${L.technology}: ${item.technologyName}`,
                    item.requirement && `${L.requirement}: ${item.requirement}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <p className="doc-muted doc-xsmall doc-side-note">
                {item.equipmentQuantity} {item.equipmentQuantity === 1 ? L.unitOne : L.unitMany}
                <br />
                {item.sampleQuantity} {item.sampleQuantity === 1 ? L.sampleOne : L.sampleMany}
              </p>
            </div>

            {(scopeLines.length > 0 || technologyLines.length > 0) && (
              <div className="doc-item-body">
                {technologyLines.map((line, lineIndex) => (
                  <p key={`t${lineIndex}`} className="doc-scope-line doc-muted">
                    {line}
                  </p>
                ))}
                {scopeLines.map((line, lineIndex) => (
                  <p key={lineIndex} className="doc-scope-line">
                    {line}
                  </p>
                ))}
              </div>
            )}

            <div className="doc-item-body doc-item-table">
              <table>
                <thead>
                  <tr>
                    <th>{L.service}</th>
                    <th>{L.deadline}</th>
                    <th className="doc-num">{L.unitPrice}</th>
                    <th className="doc-num">{L.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.services.map((service, serviceIndex) => (
                    <tr key={serviceIndex}>
                      <td>{service.description}</td>
                      <td className="doc-nowrap">
                        {service.deadlineDays} {L.days}
                      </td>
                      <td className="doc-num">{money(service.unitPrice)}</td>
                      <td className="doc-num">{money(service.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="doc-item-foot">
              <span>
                {L.subtotal} ({item.equipmentQuantity}×)
              </span>
              <span className="doc-num">{money(item.subtotal)}</span>
            </div>
          </section>
        );
      })}

      <section className="doc-summary-block">
        <h2 className="doc-section">{L.summary}</h2>
        <div className="doc-summary">
          {discount > 0 && (
            <>
              <div className="doc-summary-row">
                <span>{L.subtotal}</span>
                <span className="doc-num">{money(proposal.totalPrice)}</span>
              </div>
              <div className="doc-summary-row">
                <span>{L.discount}</span>
                <span className="doc-num">− {money(discount)}</span>
              </div>
            </>
          )}
          <div className="doc-summary-row doc-summary-total">
            <span>{L.finalPrice}</span>
            <span className="doc-num">{money(finalPrice)}</span>
          </div>
        </div>
        <div className="doc-grid doc-grid-spaced">
          <Field label={L.payment}>{proposal.paymentTermsText ? translatePaymentText(proposal.paymentTermsText, lang) : L.paymentToAgree}</Field>
          {(proposal.maxDeadlineDays ?? 0) > 0 && (
            <Field label={L.maxDeadline}>
              {proposal.maxDeadlineDays} {L.days}
            </Field>
          )}
        </div>
      </section>

      {deliverables.included.length > 0 && (
        <>
          <h2 className="doc-section">{L.deliverables}</h2>
          <div>
            {deliverables.included.map((deliverable) => {
              const label = L.deliverable[deliverable] ?? String(deliverable);
              const isInmetro = deliverable === DELIVERABLE_TYPE.SeloInmetro;
              const sealImage = isInmetro ? seal.inmetroImage : deliverable === DELIVERABLE_TYPE.SeloAnatel ? seal.image : "";
              const withSeal = sealImage !== "";
              const imageOnly = isInmetro ? seal.inmetroImageOnly : seal.imageOnly;
              return (
                <div key={deliverable} className={withSeal ? "doc-deliverable doc-deliverable-seal" : "doc-deliverable"}>
                  <span className="doc-badge">{L.included}</span>
                  {!(withSeal && imageOnly) && <span className="doc-strong">{label}</span>}
                  {withSeal && (
                    <img
                      className="doc-seal"
                      src={sealImage}
                      alt={label}
                      data-testid={isInmetro ? "document-inmetro-seal" : "document-seal"}
                    />
                  )}
                </div>
              );
            })}
            {deliverables.anatelExcluded && (
              <div className="doc-deliverable">
                <span className="doc-badge doc-badge-muted">{L.notIncluded}</span>
                <span className="doc-muted">{L.anatelGroup}</span>
              </div>
            )}
            {deliverables.inmetroExcluded && (
              <div className="doc-deliverable">
                <span className="doc-badge doc-badge-muted">{L.notIncluded}</span>
                <span className="doc-muted">{L.inmetroGroup}</span>
              </div>
            )}
          </div>
          {showResultLanguage && (
            <p className="doc-muted doc-small doc-result-language">
              {L.resultLanguage}: {L.languageNames[resultLanguage] ?? ""}
            </p>
          )}
          {deliverables.hasAnatel && !seal.imageOnly && content.anatelNotice.trim() && (
            <p className="doc-note">{fill(content.anatelNotice)}</p>
          )}
        </>
      )}

      {clauses.length > 0 && (
        <>
          <h2 className="doc-section">{L.terms}</h2>
          <ol className="doc-clauses">
            {clauses.map((clause) => (
              <li key={clause.id}>
                {clause.title.trim() && <strong>{fill(clause.title)}. </strong>}
                {fill(clause.text)}
              </li>
            ))}
          </ol>
        </>
      )}

      {proposal.notes.trim() && (
        <>
          <h2 className="doc-section">{L.notes}</h2>
          {splitParagraphs(proposal.notes).map((paragraph, index) => (
            <p key={index} className="doc-paragraph doc-preline">
              {paragraph}
            </p>
          ))}
        </>
      )}

      <section className="doc-closing">
      {closingParagraphs.length > 0 && (
        <div className="doc-block">
          {closingParagraphs.map((paragraph, index) => (
            <p key={index} className="doc-paragraph">
              {paragraph}
            </p>
          ))}
        </div>
      )}

      <h2 className="doc-section">{L.signatures}</h2>
      <div className="doc-signatures">
        <div className="doc-sign-block">
          <div className="doc-sign-space" />
          <p className="doc-sign-name">{proposal.issuedBy || "—"}</p>
          <p className="doc-sign-role">{L.commercialResponsible}</p>
          {proposal.issuedByEmail && <p className="doc-muted doc-xsmall">{proposal.issuedByEmail}</p>}
        </div>
        {signatories.map((signatory, index) => (
          <div key={index} className="doc-sign-block">
            <div className="doc-sign-space" />
            <p className="doc-sign-name">{signatory.name}</p>
            <p className="doc-sign-role">{L.technicalResponsible}</p>
            {describeSignatory(signatory) && (
              <p className="doc-muted doc-xsmall">{describeSignatory(signatory)}</p>
            )}
          </div>
        ))}
        <div className="doc-sign-block doc-sign-wide">
          <p className="doc-muted doc-xsmall doc-acceptance-text">{L.acceptanceText}</p>
          <div className="doc-sign-space" />
          <p className="doc-sign-role">{L.clientAcceptance}</p>
          <p className="doc-muted doc-xsmall">
            {L.name}: ______________________________ &nbsp; {L.date}: ____ / ____ / ________
          </p>
        </div>
      </div>
      </section>

      <footer className="doc-footer">
        {[issuerName, template.cnpj && `${L.cnpj} ${template.cnpj}`, template.website].filter(Boolean).map((part, index) => (
          <Fragment key={index}>
            {index > 0 && " · "}
            {part}
          </Fragment>
        ))}
        {issuerName ? " · " : ""}
        {proposal.displayCode}
      </footer>
    </article>
  );
};

export default ProposalDocument;
