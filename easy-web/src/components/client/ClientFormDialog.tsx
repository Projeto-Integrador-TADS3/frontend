import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AuditHistoryLink from "@/components/AuditHistoryLink";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import VersionHistoryDialog from "@/components/VersionHistoryDialog";
import { cnpjDigits, isValidCnpj, isValidEmail, maskCnpj } from "@/lib/validation";
import {
  AUDIT_ENTITIES,
  ClientDto,
  createClient,
  CreateClientPayload,
  updateClient,
  VERSIONED_ENTITIES,
} from "@/lib/catalog";

const TEXT_FIELDS = [
  "name",
  "tradeName",
  "cnpj",
  "stateRegistration",
  "municipalRegistration",
  "email",
  "phone",
  "website",
  "segment",
  "zipCode",
  "street",
  "number",
  "complement",
  "district",
  "city",
  "state",
  "address",
  "notes",
  "defaultPaymentTerms",
] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type ClientForm = Record<TextField, string>;

interface ContactDraft {
  key: string;
  id?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

let contactCounter = 0;
const newContact = (partial: Partial<ContactDraft> = {}): ContactDraft => {
  contactCounter += 1;
  return { key: `contact-${contactCounter}`, name: "", email: "", phone: "", role: "", ...partial };
};

const emptyForm = TEXT_FIELDS.reduce((acc, field) => ({ ...acc, [field]: "" }), {} as ClientForm);

const formFromClient = (client: ClientDto | null): ClientForm =>
  client
    ? TEXT_FIELDS.reduce(
        (acc, field) => ({ ...acc, [field]: (client[field] as string | undefined) ?? "" }),
        {} as ClientForm,
      )
    : emptyForm;

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

const Field = ({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={`flex flex-col gap-1 ${className ?? ""}`}>
    <label className="text-xs font-medium text-muted-foreground">
      {label}
      {required && <span className="text-red-500"> *</span>}
    </label>
    {children}
  </div>
);

interface ClientFormDialogProps {
  open: boolean;
  client: ClientDto | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (client: ClientDto, mode: "created" | "updated") => void;
}

const ClientFormBody = ({
  client,
  onClose,
  onSaved,
}: {
  client: ClientDto | null;
  onClose: () => void;
  onSaved: ClientFormDialogProps["onSaved"];
}) => {
  const { canSeePrices } = useCanSeePrices();
  const [form, setForm] = useState<ClientForm>(() => formFromClient(client));
  const [contacts, setContacts] = useState<ContactDraft[]>(() =>
    client && client.contacts.length > 0
      ? client.contacts.map((contact) =>
          newContact({
            id: contact.id,
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            role: contact.role ?? "",
          }),
        )
      : [newContact()],
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const set = (field: TextField) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const updateContact = (key: string, patch: Partial<ContactDraft>) =>
    setContacts((current) =>
      current.map((contact) => (contact.key === key ? { ...contact, ...patch } : contact)),
    );

  const validContacts = contacts.filter((contact) => contact.name.trim());
  const canSubmit = form.name.trim() && form.cnpj.trim() && validContacts.length > 0 && !isSubmitting;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!canSubmit) {
      setErrorMessage("Informe razão social, CNPJ e pelo menos um contato com nome.");
      return;
    }
    if (!isValidCnpj(form.cnpj)) {
      setErrorMessage("CNPJ inválido. Confira os 14 dígitos.");
      return;
    }
    if (form.email.trim() && !isValidEmail(form.email)) {
      setErrorMessage("E-mail da empresa inválido.");
      return;
    }
    const badContact = validContacts.find((contact) => !isValidEmail(contact.email));
    if (badContact) {
      setErrorMessage(`Informe um e-mail válido para o contato "${badContact.name.trim()}".`);
      return;
    }
    if (form.state.trim() && form.state.trim().length !== 2) {
      setErrorMessage("A UF deve ter 2 letras.");
      return;
    }

    const payload = TEXT_FIELDS.reduce(
      (acc, field) => ({ ...acc, [field]: form[field].trim() }),
      {} as Record<TextField, string>,
    );

    // Condição de pagamento é dado comercial: quem não vê valores não recebe nem envia.
    const { defaultPaymentTerms, ...rest } = payload;
    const body: CreateClientPayload = {
      ...rest,
      ...(canSeePrices ? { defaultPaymentTerms } : {}),
      state: payload.state.toUpperCase(),
      contacts: validContacts.map((contact) => ({
        ...(contact.id ? { id: contact.id } : {}),
        name: contact.name.trim(),
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        role: contact.role.trim() || undefined,
      })),
    };

    setIsSubmitting(true);
    try {
      if (client) {
        onSaved(await updateClient(client.id, body), "updated");
      } else {
        onSaved(await createClient(body), "created");
      }
      onClose();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Não foi possível salvar o cliente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
          <DialogTitle>
            {client ? "Editar cliente" : "Novo cliente"}
            {client?.version ? (
              <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                v{client.version}
              </span>
            ) : null}
          </DialogTitle>
          {client && (
            <div className="flex items-center gap-3">
              <VersionHistoryDialog
                entityName={VERSIONED_ENTITIES.Client}
                entityId={client.id}
                title={client.name}
              />
              <AuditHistoryLink entityName={AUDIT_ENTITIES.Client} entityId={client.id} />
            </div>
          )}
        </div>
      </DialogHeader>

      <div className="space-y-6">
        <section>
          <h3 className="mb-3 text-sm font-semibold">Dados cadastrais</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Razão social" required>
              <input value={form.name} onChange={set("name")} className={inputClass} />
            </Field>
            <Field label="Nome fantasia">
              <input value={form.tradeName} onChange={set("tradeName")} className={inputClass} />
            </Field>
            <Field label="CNPJ" required>
              <input
                value={form.cnpj}
                onChange={(event) => setForm((current) => ({ ...current, cnpj: maskCnpj(event.target.value) }))}
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
                aria-invalid={form.cnpj.length > 0 && cnpjDigits(form.cnpj).length === 14 && !isValidCnpj(form.cnpj)}
                className={inputClass}
              />
            </Field>
            <Field label="Segmento">
              <input value={form.segment} onChange={set("segment")} className={inputClass} />
            </Field>
            <Field label="Inscrição estadual">
              <input value={form.stateRegistration} onChange={set("stateRegistration")} className={inputClass} />
            </Field>
            <Field label="Inscrição municipal">
              <input value={form.municipalRegistration} onChange={set("municipalRegistration")} className={inputClass} />
            </Field>
            <Field label="E-mail da empresa">
              <input type="email" value={form.email} onChange={set("email")} className={inputClass} />
            </Field>
            <Field label="Telefone da empresa">
              <input value={form.phone} onChange={set("phone")} className={inputClass} />
            </Field>
            <Field label="Site" className="md:col-span-2">
              <input value={form.website} onChange={set("website")} placeholder="https://" className={inputClass} />
            </Field>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold">Endereço</h3>
          <div className="grid gap-3 md:grid-cols-6">
            <Field label="CEP" className="md:col-span-2">
              <input value={form.zipCode} onChange={set("zipCode")} placeholder="00000-000" className={inputClass} />
            </Field>
            <Field label="Logradouro" className="md:col-span-3">
              <input value={form.street} onChange={set("street")} className={inputClass} />
            </Field>
            <Field label="Número">
              <input value={form.number} onChange={set("number")} className={inputClass} />
            </Field>
            <Field label="Complemento" className="md:col-span-2">
              <input value={form.complement} onChange={set("complement")} className={inputClass} />
            </Field>
            <Field label="Bairro" className="md:col-span-2">
              <input value={form.district} onChange={set("district")} className={inputClass} />
            </Field>
            <Field label="Cidade">
              <input value={form.city} onChange={set("city")} className={inputClass} />
            </Field>
            <Field label="UF">
              <input value={form.state} onChange={set("state")} maxLength={2} placeholder="SP" className={`${inputClass} uppercase`} />
            </Field>
            {form.address && (
              <Field label="Endereço livre (legado)" className="md:col-span-6">
                <input value={form.address} onChange={set("address")} className={inputClass} />
              </Field>
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">
              Contatos <span className="text-red-500">*</span>
            </h3>
            <button
              type="button"
              onClick={() => setContacts((current) => [...current, newContact()])}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar contato
            </button>
          </div>
          <div className="space-y-3">
            {contacts.map((contact, index) => (
              <div key={contact.key} className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                <input
                  value={contact.name}
                  onChange={(event) => updateContact(contact.key, { name: event.target.value })}
                  placeholder={index === 0 ? "Nome (contato principal)" : "Nome"}
                  className={inputClass}
                />
                <input
                  value={contact.role}
                  onChange={(event) => updateContact(contact.key, { role: event.target.value })}
                  placeholder="Cargo / função"
                  className={inputClass}
                />
                <input
                  type="email"
                  value={contact.email}
                  onChange={(event) => updateContact(contact.key, { email: event.target.value })}
                  placeholder="E-mail"
                  className={inputClass}
                />
                <input
                  value={contact.phone}
                  onChange={(event) => updateContact(contact.key, { phone: event.target.value })}
                  placeholder="Telefone"
                  className={inputClass}
                />
                <button
                  type="button"
                  disabled={contacts.length <= 1}
                  onClick={() => setContacts((current) => current.filter((item) => item.key !== contact.key))}
                  className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Remover contato"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {canSeePrices && (
          <section>
            <Field label="Condição de pagamento padrão">
              <input
                value={form.defaultPaymentTerms}
                onChange={set("defaultPaymentTerms")}
                maxLength={300}
                placeholder="Ex.: Faturado 28 DDL"
                className={inputClass}
              />
              <span className="text-[11px] text-muted-foreground">
                Pré-preenche a forma de pagamento das novas propostas deste cliente ("Conforme cadastro").
              </span>
            </Field>
          </section>
        )}

        <section>
          <Field label="Observações">
            <textarea rows={3} value={form.notes} onChange={set("notes")} className={`${inputClass} resize-none`} />
          </Field>
        </section>

        {errorMessage && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errorMessage}
          </p>
        )}
      </div>

      <DialogFooter className="mt-6">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-accent"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Save className="h-4 w-4" />
          {isSubmitting ? "Salvando..." : "Salvar"}
        </button>
      </DialogFooter>
    </form>
  );
};

const ClientFormDialog = ({ open, client, onOpenChange, onSaved }: ClientFormDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[820px]">
      {open && (
        <ClientFormBody
          key={client?.id ?? "new"}
          client={client}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      )}
    </DialogContent>
  </Dialog>
);

export default ClientFormDialog;
