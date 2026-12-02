import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import FormCombobox from "@/components/FormCombobox";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CERTIFICATION_BODY_TYPE,
  CERTIFICATION_BODY_TYPE_LABELS,
  createCertificationBody,
  DELIVERABLE_HINTS,
  DELIVERABLE_LABELS,
  DELIVERABLE_TYPE,
  DISCOUNT_TYPE,
  formatCurrency,
  PAYMENT_METHOD,
  PAYMENT_METHOD_LABELS,
  PROPOSAL_LANGUAGE_LABELS,
  type CertificationBodyDto,
  type LaboratoryDto,
  type UserDto,
} from "@/lib/catalog";
import {
  buildPaymentTermsPreview,
  computeDiscount,
  discountError,
  todayIso,
  type ProposalDetailsDraft,
} from "@/lib/proposal-details-draft";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

type Patch = (patch: Partial<ProposalDetailsDraft>) => void;

const fieldClass =
  "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-60";
const labelClass = "mb-1.5 block text-sm font-medium text-muted-foreground";

const Field = ({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  /** Mostrado no lugar da dica, em vermelho. */
  error?: string | null;
  children: ReactNode;
}) => (
  <div>
    <label htmlFor={htmlFor} className={labelClass}>
      {label}
    </label>
    {children}
    {error ? (
      <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="mt-1 text-xs text-red-600">
        {error}
      </p>
    ) : (
      hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    )}
  </div>
);

const daysBetween = (fromIso: string, toIso: string) => {
  const from = new Date(`${fromIso}T12:00:00`);
  const to = new Date(`${toIso}T12:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
};

// ---------------------------------------------------------------- Solicitação

interface RequestFieldsProps {
  draft: ProposalDetailsDraft;
  onChange: Patch;
  laboratories: LaboratoryDto[];
  certificationBodies: CertificationBodyDto[];
  /** Data de emissão da revisão sendo editada; padrão hoje. */
  issuedAt?: string;
  disabled?: boolean;
}

export const RequestFields = ({
  draft,
  onChange,
  laboratories,
  certificationBodies,
  issuedAt,
  disabled,
}: RequestFieldsProps) => {
  const today = todayIso();
  const responseDays = draft.requestedAt ? daysBetween(draft.requestedAt, issuedAt ?? today) : null;
  const selectedLab = laboratories.find((lab) => lab.id === draft.laboratoryId);

  const selectBody = (id: string) => {
    const body = certificationBodies.find((item) => item.id === id);
    const previous = certificationBodies.find((item) => item.id === draft.certificationBodyId);
    // Troca o contato só se ele ainda é o padrão do organismo anterior (ou está vazio).
    const keepEmail = draft.certificationBodyContactEmail && draft.certificationBodyContactEmail !== previous?.email;
    const keepPhone = draft.certificationBodyContactPhone && draft.certificationBodyContactPhone !== previous?.phone;
    onChange({
      certificationBodyId: id,
      certificationBodyContactEmail: keepEmail ? draft.certificationBodyContactEmail : body?.email ?? "",
      certificationBodyContactPhone: keepPhone ? draft.certificationBodyContactPhone : body?.phone ?? "",
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Data da solicitação"
          htmlFor="requestedAt"
          hint={
            responseDays === null
              ? "Proposta antiga, sem data registrada."
              : responseDays === 0
                ? "Respondida no mesmo dia."
                : `Tempo de resposta: ${responseDays} ${responseDays === 1 ? "dia" : "dias"}.`
          }
        >
          <input
            id="requestedAt"
            type="date"
            max={today}
            value={draft.requestedAt}
            disabled={disabled}
            onChange={(event) => onChange({ requestedAt: event.target.value })}
            className={fieldClass}
          />
        </Field>

        {laboratories.length > 1 && (
          <Field label="Laboratório" htmlFor="laboratoryId" hint="Laboratório que executa os serviços desta proposta.">
            <select
              id="laboratoryId"
              value={draft.laboratoryId}
              disabled={disabled}
              onChange={(event) => onChange({ laboratoryId: event.target.value })}
              className={fieldClass}
            >
              <option value="">Selecione o laboratório</option>
              {laboratories.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {laboratories.length === 1 && (
          <Field label="Laboratório" hint="Laboratório que executa os serviços desta proposta. É o único ativo, por isso já vem escolhido.">
            <p className="rounded-lg border border-dashed border-border px-4 py-2.5 text-sm">
              {selectedLab?.name ?? laboratories[0].name}
            </p>
          </Field>
        )}
      </div>

      <div className="rounded-lg border border-border p-4">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-medium">Solicitada via organismo certificador</span>
            <span className="block text-xs text-muted-foreground">
              Marque quando quem pediu a proposta foi um organismo certificador (OCD, OCP ou outro), e não o cliente direto. O organismo e a referência do pedido ficam gravados na proposta.
            </span>
          </span>
          <Switch
            checked={draft.hasCertificationBody}
            disabled={disabled}
            onCheckedChange={(checked) => onChange({ hasCertificationBody: checked })}
          />
        </label>

        {draft.hasCertificationBody && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <span className={labelClass}>Organismo</span>
              <CertificationBodyPicker
                bodies={certificationBodies}
                value={draft.certificationBodyId}
                onChange={selectBody}
                disabled={disabled}
              />
            </div>
            <Field label="Referência da solicitação" htmlFor="cbReference" hint="Número do requisito, protocolo ou assunto do e-mail do organismo.">
              <input
                id="cbReference"
                value={draft.certificationBodyReference}
                maxLength={200}
                disabled={disabled}
                onChange={(event) => onChange({ certificationBodyReference: event.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Contato no organismo" htmlFor="cbContact">
              <input
                id="cbContact"
                value={draft.certificationBodyContactName}
                maxLength={120}
                disabled={disabled}
                onChange={(event) => onChange({ certificationBodyContactName: event.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="E-mail" htmlFor="cbEmail">
              <input
                id="cbEmail"
                type="email"
                value={draft.certificationBodyContactEmail}
                maxLength={180}
                disabled={disabled}
                onChange={(event) => onChange({ certificationBodyContactEmail: event.target.value })}
                className={fieldClass}
              />
            </Field>
            <Field label="Telefone" htmlFor="cbPhone">
              <input
                id="cbPhone"
                value={draft.certificationBodyContactPhone}
                maxLength={30}
                disabled={disabled}
                onChange={(event) => onChange({ certificationBodyContactPhone: event.target.value })}
                className={fieldClass}
              />
            </Field>
          </div>
        )}
      </div>
    </div>
  );
};

const CertificationBodyPicker = ({
  bodies,
  value,
  onChange,
  disabled,
}: {
  bodies: CertificationBodyDto[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) => {
  const [creating, setCreating] = useState(false);

  return (
    <>
      <FormCombobox
        value={value}
        onChange={onChange}
        disabled={disabled}
        size="sm"
        placeholder="Selecione o organismo"
        searchPlaceholder="Buscar organismo..."
        emptyText="Nenhum organismo encontrado."
        options={bodies.map((body) => ({
          value: body.id,
          label: body.name,
          description: [CERTIFICATION_BODY_TYPE_LABELS[body.type], body.email].filter(Boolean).join(" · "),
        }))}
        footer={(close) => (
          <button
            type="button"
            onClick={() => {
              close();
              setCreating(true);
            }}
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
          >
            <Plus className="h-4 w-4" />
            Cadastrar novo organismo
          </button>
        )}
      />
      <CertificationBodyQuickCreate open={creating} onOpenChange={setCreating} onCreated={(body) => onChange(body.id)} />
    </>
  );
};

const CertificationBodyQuickCreate = ({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (body: CertificationBodyDto) => void;
}) => {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [type, setType] = useState<number>(CERTIFICATION_BODY_TYPE.OCD);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => createCertificationBody({ name: name.trim(), type, email: email.trim(), phone: phone.trim(), isActive: true }),
    onSuccess: async (body) => {
      queryClient.setQueryData<CertificationBodyDto[]>(queryKeys.catalog.certificationBodies, (current) =>
        current ? [...current, body].sort((a, b) => a.name.localeCompare(b.name)) : [body],
      );
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.certificationBodies });
      onCreated(body);
      onOpenChange(false);
      setName("");
      setEmail("");
      setPhone("");
      setType(CERTIFICATION_BODY_TYPE.OCD);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Não foi possível cadastrar o organismo."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo organismo certificador</DialogTitle>
          <DialogDescription>Fica disponível para as próximas propostas.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            if (!name.trim()) {
              setError("Informe o nome do organismo.");
              return;
            }
            mutation.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <Field label="Nome" htmlFor="newCbName">
              <input id="newCbName" autoFocus value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className={fieldClass} />
            </Field>
            <Field label="Tipo" htmlFor="newCbType">
              <select id="newCbType" value={type} onChange={(e) => setType(Number(e.target.value))} className={fieldClass}>
                {Object.entries(CERTIFICATION_BODY_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-mail" htmlFor="newCbEmail">
              <input id="newCbEmail" type="email" value={email} maxLength={180} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
            </Field>
            <Field label="Telefone" htmlFor="newCbPhone">
              <input id="newCbPhone" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
            </Field>
          </div>
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background hover:opacity-90 disabled:opacity-40"
            >
              {mutation.isPending ? "Salvando..." : "Cadastrar"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// ---------------------------------------------------------------- Entrega

const segmentClass = (active: boolean) =>
  cn(
    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
    active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
  );

const LanguageToggle = ({
  value,
  onChange,
  disabled,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label: string;
}) => (
  <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-border p-1">
    {Object.entries(PROPOSAL_LANGUAGE_LABELS).map(([key, text]) => (
      <button
        key={key}
        type="button"
        role="radio"
        aria-checked={value === Number(key)}
        disabled={disabled}
        onClick={() => onChange(Number(key))}
        className={segmentClass(value === Number(key))}
      >
        {text}
      </button>
    ))}
  </div>
);

const deliverableOptions = Object.entries(DELIVERABLE_LABELS);

export const DeliveryFields = ({
  draft,
  onChange,
  disabled,
  automaticSeal,
}: {
  draft: ProposalDetailsDraft;
  onChange: Patch;
  disabled?: boolean;
  /** Selo Anatel calculado pelos itens (equipamento acreditado). O usuário não marca nem desmarca. */
  automaticSeal?: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  // Também abre quando o idioma do resultado chega preenchido (revisão, repetir, rascunho).
  const showResultLanguage = expanded || draft.resultLanguage !== null;
  const toggle = (value: number) =>
    onChange({
      deliverables: draft.deliverables.includes(value)
        ? draft.deliverables.filter((item) => item !== value)
        : [...draft.deliverables, value].sort((a, b) => a - b),
    });

  return (
    <div className="space-y-5">
      <div>
        <span className={labelClass}>O que será entregue ao cliente</span>
        <p className="mb-2 text-xs text-muted-foreground">
          Marque o que o cliente recebe ao final do serviço. Cada item marcado aparece na seção “Entregáveis” do
          documento da proposta. O Selo e o Certificado Anatel também incluem, no documento, o aviso da homologação Anatel.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {deliverableOptions.map(([key, text], index) => {
            const value = Number(key);
            const isSeal = value === DELIVERABLE_TYPE.SeloAnatel && automaticSeal !== undefined;
            const active = isSeal ? Boolean(automaticSeal) : draft.deliverables.includes(value);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                disabled={disabled || isSeal}
                title={
                  isSeal
                    ? automaticSeal
                      ? "Automático: a proposta tem equipamento acreditado."
                      : "Automático: entra quando a proposta tiver equipamento acreditado."
                    : undefined
                }
                onClick={() => toggle(value)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed",
                  // Quantidade ímpar: o último cartão ocupa a linha toda, sem deixar um buraco na grade de 2 colunas.
                  deliverableOptions.length % 2 === 1 && index === deliverableOptions.length - 1 && "sm:col-span-2",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-input text-foreground hover:border-foreground/60",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold",
                    active ? "border-background bg-background text-foreground" : "border-input",
                  )}
                >
                  {active ? "✓" : ""}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{text}</span>
                  <span className={cn("block text-xs", active ? "text-background/80" : "text-muted-foreground")}>
                    {DELIVERABLE_HINTS[value]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {automaticSeal !== undefined && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            O selo Anatel é automático: entra quando há equipamento acreditado nos itens.
          </p>
        )}
        {draft.deliverables.length === 0 && !automaticSeal && (
          <p className="mt-1.5 text-xs text-muted-foreground">Nenhum entregável marcado. Pode ficar assim, se for o caso.</p>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-6">
        <div>
          <span className={labelClass}>Idioma da proposta</span>
          <p className="mb-1.5 max-w-xs text-xs text-muted-foreground">Língua do documento que o cliente recebe.</p>
          <LanguageToggle
            label="Idioma da proposta"
            value={draft.language}
            disabled={disabled}
            onChange={(language) =>
              onChange({ language, resultLanguage: draft.resultLanguage === language ? null : draft.resultLanguage })
            }
          />
        </div>

        {showResultLanguage ? (
          <div>
            <span className={labelClass}>Idioma do resultado</span>
            <p className="mb-1.5 max-w-xs text-xs text-muted-foreground">Língua dos certificados e relatórios entregues.</p>
            <div className="flex items-center gap-3">
              <LanguageToggle
                label="Idioma do resultado"
                value={draft.resultLanguage ?? draft.language}
                disabled={disabled}
                onChange={(value) => onChange({ resultLanguage: value === draft.language ? null : value })}
              />
              <button
                type="button"
                className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                onClick={() => {
                  setExpanded(false);
                  onChange({ resultLanguage: null });
                }}
              >
                Usar o da proposta
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setExpanded(true)}
            className="pb-2 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Certificados em outro idioma
          </button>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Comercial

interface CommercialFieldsProps {
  draft: ProposalDetailsDraft;
  onChange: Patch;
  /** Total cheio dos itens; null enquanto não dá para calcular. */
  total: number | null;
  clientId?: string;
  clientDefaultTerms?: string | null;
  isAdmin: boolean;
  users: UserDto[];
  currentUserId?: string;
  currentUserName?: string;
  disabled?: boolean;
}

export const CommercialFields = ({
  draft,
  onChange,
  total,
  clientId,
  clientDefaultTerms,
  isAdmin,
  users,
  currentUserId,
  currentUserName,
  disabled,
}: CommercialFieldsProps) => {
  const hasTerms = !!clientDefaultTerms?.trim();
  const discount = computeDiscount(total, draft.discountType, draft.discountValue);
  const discountProblem = draft.discountValue.trim() ? discountError(draft, total) : null;
  const termsMissing = draft.paymentMethod === PAYMENT_METHOD.ConformeCadastro && !hasTerms && !!clientId;
  const preview = buildPaymentTermsPreview(draft, clientDefaultTerms);
  const responsibleOptions = users.filter((user) => user.role === "Comercial" || user.role === "Admin");

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Desconto"
          htmlFor="discountValue"
          error={discountProblem}
          hint={
            discount && discount.amount > 0
              ? `− ${formatCurrency(discount.amount)}${
                  draft.discountType === DISCOUNT_TYPE.Valor ? ` · ${discount.percent.toFixed(1).replace(".", ",")}%` : ""
                } · valor final ${formatCurrency(discount.finalPrice)}`
              : "Sobre o total da proposta. Os subtotais dos itens não mudam."
          }
        >
          <div className="flex gap-2">
            <input
              id="discountValue"
              aria-invalid={!!discountProblem}
              aria-describedby={discountProblem ? "discountValue-error" : undefined}
              inputMode="decimal"
              placeholder="0"
              value={draft.discountValue}
              disabled={disabled}
              onChange={(event) => onChange({ discountValue: event.target.value })}
              className={cn(fieldClass, discountProblem && "border-red-400 focus:border-red-500")}
            />
            <div role="radiogroup" aria-label="Tipo de desconto" className="inline-flex shrink-0 rounded-lg border border-border p-1">
              {[
                [DISCOUNT_TYPE.Percentual, "%"],
                [DISCOUNT_TYPE.Valor, "R$"],
              ].map(([value, text]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={draft.discountType === value}
                  disabled={disabled}
                  onClick={() => onChange({ discountType: Number(value) })}
                  className={segmentClass(draft.discountType === value)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        </Field>

        <Field label="Responsável comercial" htmlFor="responsible">
          {isAdmin ? (
            <select
              id="responsible"
              value={draft.userId || currentUserId || ""}
              disabled={disabled}
              onChange={(event) => onChange({ userId: event.target.value })}
              className={fieldClass}
            >
              {responsibleOptions.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                  {user.id === currentUserId ? " (você)" : ""}
                </option>
              ))}
            </select>
          ) : (
            <p className="rounded-lg border border-dashed border-border px-4 py-2.5 text-sm">{currentUserName ?? "Você"}</p>
          )}
        </Field>
      </div>

      <div>
        <span className={labelClass}>Forma de pagamento</span>
        <div role="radiogroup" aria-label="Forma de pagamento" className="grid gap-2 sm:grid-cols-3">
          {[PAYMENT_METHOD.ConformeCadastro, PAYMENT_METHOD.AVista, PAYMENT_METHOD.Parcelado].map((method) => {
            const active = draft.paymentMethod === method;
            const unavailable = method === PAYMENT_METHOD.ConformeCadastro && !hasTerms;
            return (
              <button
                key={method}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled || unavailable}
                onClick={() => onChange({ paymentMethod: method })}
                className={cn(
                  "rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-not-allowed",
                  active ? "border-foreground bg-accent/50" : "border-border hover:border-foreground/40",
                  unavailable && "opacity-60",
                )}
              >
                <span className="block font-medium">{PAYMENT_METHOD_LABELS[method]}</span>
                {method === PAYMENT_METHOD.ConformeCadastro && (
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {hasTerms ? clientDefaultTerms : clientId ? "Sem condição no cadastro" : "Escolha o cliente"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {termsMissing && (
          <p role="alert" className="mt-1.5 text-xs text-red-600">
            A proposta usava a condição do cadastro, mas o cliente não tem mais uma. Escolha à vista ou parcelado.
          </p>
        )}
        {!hasTerms && clientId && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            Para usar a condição do cliente,{" "}
            <Link to={`/admin/clientes/${clientId}`} className="underline underline-offset-2 hover:text-foreground">
              defina no cadastro do cliente
            </Link>
            .
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[160px_1fr]">
        {draft.paymentMethod === PAYMENT_METHOD.Parcelado && (
          <Field label="Parcelas" htmlFor="installments">
            <input
              id="installments"
              type="number"
              min={2}
              max={24}
              step={1}
              value={draft.installments}
              disabled={disabled}
              onChange={(event) => onChange({ installments: event.target.value })}
              className={fieldClass}
            />
          </Field>
        )}
        <div className={draft.paymentMethod === PAYMENT_METHOD.Parcelado ? "" : "md:col-span-2"}>
          <Field label="Observação de pagamento (opcional)" htmlFor="paymentNotes" hint={preview ? `No documento: ${preview}` : undefined}>
            <input
              id="paymentNotes"
              value={draft.paymentNotes}
              maxLength={300}
              disabled={disabled}
              placeholder="Ex.: boleto, 50% na aprovação"
              onChange={(event) => onChange({ paymentNotes: event.target.value })}
              className={fieldClass}
            />
          </Field>
        </div>
      </div>
    </div>
  );
};
