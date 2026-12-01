import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, RefreshCw, RotateCcw, Save, Undo2 } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import LogoField from "@/components/proposal/LogoField";
import ModelHistorySheet from "@/components/proposal/ModelHistorySheet";
import SignatoriesEditor from "@/components/proposal/SignatoriesEditor";
import UnsavedChangesGuard from "@/components/UnsavedChangesGuard";
import { ModelClauseEditor } from "@/components/proposal/ClauseEditors";
import ProposalDocument from "@/components/proposal/ProposalDocument";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTokenInsertion } from "@/hooks/use-token-insertion";
import {
  DocumentSignatoryDto,
  DocumentTextSetDto,
  ProposalDocumentSettingsDto,
  SaveProposalDocumentSettingsPayload,
  formatDateTime,
  getProposalDocumentSettings,
  getUsers,
  removeProposalDocumentInmetroSeal,
  removeProposalDocumentLogo,
  removeProposalDocumentSeal,
  restoreProposalDocumentSettings,
  saveProposalDocumentSettings,
  uploadProposalDocumentInmetroSeal,
  uploadProposalDocumentLogo,
  uploadProposalDocumentSeal,
} from "@/lib/catalog";
import { CLAUSE_TEXT_LIMIT, CLAUSE_TITLE_LIMIT, TEXT_LIMIT } from "@/lib/document-limits";
import { prepareInmetroSeal, prepareLogo, prepareSeal } from "@/lib/logo-image";
import { findUnknownTokens, TOKEN_HELP } from "@/lib/proposal-document";
import { buildSampleDocument } from "@/lib/proposal-document-sample";
import { queryKeys } from "@/lib/query-keys";

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40";

type Lang = "pt" | "en";
type TextField = "intro" | "anatelNotice" | "closing";
type SealKind = "anatel" | "inmetro";

const toPayload = (settings: ProposalDocumentSettingsDto): SaveProposalDocumentSettingsPayload => ({
  legalName: settings.legalName,
  tradeName: settings.tradeName,
  cnpj: settings.cnpj,
  stateRegistration: settings.stateRegistration,
  address: settings.address,
  phone: settings.phone,
  email: settings.email,
  website: settings.website,
  accreditation: settings.accreditation,
  validityDays: settings.validityDays,
  texts: settings.texts,
  signatories: settings.signatories,
  sealImageOnly: settings.sealImageOnly,
  version: settings.isSaved ? settings.version : null,
});

const Label = ({ children, hint }: { children: React.ReactNode; hint?: string }) => (
  <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium">
    <span>{children}</span>
    {hint && <span className="whitespace-nowrap font-normal text-muted-foreground">{hint}</span>}
  </span>
);

const TEXT_FIELDS: { key: TextField; label: string; help: string; rows: number }[] = [
  { key: "intro", label: "Abertura", help: "Parágrafos antes do escopo. Separe parágrafos com uma linha em branco.", rows: 4 },
  { key: "anatelNotice", label: "Aviso da homologação Anatel", help: "Só aparece no documento quando a proposta inclui Selo Anatel ou Certificado Anatel, e some se o selo estiver em \"só a imagem\".", rows: 4 },
  { key: "closing", label: "Fechamento", help: "Texto antes das assinaturas.", rows: 3 },
];

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const ModeloProposta = () => {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: queryKeys.proposalDocumentSettings,
    queryFn: getProposalDocumentSettings,
    refetchOnWindowFocus: false,
  });
  const usersQuery = useQuery({ queryKey: queryKeys.users, queryFn: getUsers });

  const [form, setForm] = useState<SaveProposalDocumentSettingsPayload | null>(null);
  const [lang, setLang] = useState<Lang>("pt");
  const [previewAnatel, setPreviewAnatel] = useState(true);
  const [previewInmetro, setPreviewInmetro] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const { containerRef, insert } = useTokenInsertion();

  const settings = settingsQuery.data;

  // O formulário é carregado uma vez; depois só muda por ação explícita (salvar, restaurar, descartar),
  // para um refetch ou o envio da logo não apagar o que a pessoa está digitando.
  useEffect(() => {
    if (settings && form === null) setForm(toPayload(settings));
  }, [settings, form]);

  const dirty = useMemo(
    () => !!settings && !!form && JSON.stringify(toPayload(settings)) !== JSON.stringify(form),
    [settings, form],
  );

  const applySaved = (saved: ProposalDocumentSettingsDto, notice: string) => {
    queryClient.setQueryData(queryKeys.proposalDocumentSettings, saved);
    queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentSettings });
    queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentModel });
    queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentRoot });
    setForm(toPayload(saved));
    setStale(false);
    setMessage(notice);
  };

  const onFailure = (fallback: string) => (err: unknown) => {
    const text = errorMessage(err, fallback);
    setError(text);
    setStale(text.includes("alterado por outra pessoa"));
  };

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  const saveMutation = useMutation({
    mutationFn: saveProposalDocumentSettings,
    onMutate: clearFeedback,
    onSuccess: (saved) => applySaved(saved, `Modelo salvo como versão ${saved.version}. Propostas novas e ainda não geradas passam a usar estes textos.`),
    onError: onFailure("Não foi possível salvar o modelo."),
  });

  const restoreMutation = useMutation({
    mutationFn: (version: number) => restoreProposalDocumentSettings(version, settings?.isSaved ? settings.version : null),
    onMutate: clearFeedback,
    onSuccess: (saved) => {
      setHistoryOpen(false);
      applySaved(saved, `Versão restaurada: o conteúdo antigo virou a versão ${saved.version}.`);
    },
    onError: onFailure("Não foi possível restaurar a versão."),
  });

  // A logo é enviada na hora, sem esperar o botão salvar, e só atualiza a versão do formulário.
  const logoMutation = useMutation({
    mutationFn: async (action: { file?: File }) => {
      const version = settings?.isSaved ? settings.version : null;
      if (!action.file) return removeProposalDocumentLogo(version);
      const prepared = await prepareLogo(action.file);
      return uploadProposalDocumentLogo(prepared.blob, prepared.fileName, version);
    },
    onMutate: clearFeedback,
    onSuccess: (saved, action) => {
      queryClient.setQueryData(queryKeys.proposalDocumentSettings, saved);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentRoot });
      setForm((current) => (current ? { ...current, version: saved.version } : toPayload(saved)));
      setMessage(action.file ? "Logo atualizada." : "Logo removida.");
    },
    onError: onFailure("Não foi possível atualizar a logo."),
  });

  // Os selos (Anatel e Inmetro) também são enviados na hora. "Só a imagem" é uma opção só para os dois: remover a
  // última imagem de selo a desliga na API, então o formulário acompanha.
  const sealMutation = useMutation({
    mutationFn: async (action: { kind: SealKind; file?: File }) => {
      const version = settings?.isSaved ? settings.version : null;
      const inmetro = action.kind === "inmetro";
      if (!action.file) return inmetro ? removeProposalDocumentInmetroSeal(version) : removeProposalDocumentSeal(version);
      const prepared = await (inmetro ? prepareInmetroSeal(action.file) : prepareSeal(action.file));
      return inmetro
        ? uploadProposalDocumentInmetroSeal(prepared.blob, prepared.fileName, version)
        : uploadProposalDocumentSeal(prepared.blob, prepared.fileName, version);
    },
    onMutate: clearFeedback,
    onSuccess: (saved, action) => {
      queryClient.setQueryData(queryKeys.proposalDocumentSettings, saved);
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalDocumentRoot });
      const stillHasImage = !!saved.sealDataUrl || !!saved.inmetroSealDataUrl;
      setForm((current) =>
        current
          ? { ...current, version: saved.version, sealImageOnly: current.sealImageOnly && (!!action.file || stillHasImage) }
          : toPayload(saved),
      );
      const name = action.kind === "inmetro" ? "Selo Inmetro" : "Selo Anatel";
      setMessage(action.file ? `${name} atualizado.` : `${name} removido.`);
    },
    onError: onFailure("Não foi possível atualizar o selo."),
  });
  const sealUploading = (kind: SealKind) => sealMutation.isPending && sealMutation.variables?.kind === kind;

  const allowed = useMemo(() => settings?.allowedTokens ?? [], [settings?.allowedTokens]);

  const issues = useMemo(() => {
    if (!form) return [];
    const list: string[] = [];
    (["pt", "en"] as Lang[]).forEach((l) => {
      const name = l === "pt" ? "português" : "inglês";
      const set = form.texts[l];
      TEXT_FIELDS.forEach(({ key, label }) => {
        const unknown = findUnknownTokens(set[key], allowed);
        if (unknown.length > 0) list.push(`${label} (${name}): campo ${unknown.map((u) => `{${u}}`).join(", ")} não existe.`);
      });
      set.clauses.forEach((clause, index) => {
        const label = `Cláusula ${index + 1} (${name})`;
        const unknown = findUnknownTokens(`${clause.title} ${clause.text}`, allowed);
        if (unknown.length > 0) list.push(`${label}: campo ${unknown.map((u) => `{${u}}`).join(", ")} não existe.`);
        if (!clause.text.trim()) list.push(`${label}: o texto é obrigatório.`);
        if (clause.text.length > CLAUSE_TEXT_LIMIT) list.push(`${label}: o texto passa de ${CLAUSE_TEXT_LIMIT} caracteres.`);
        if (clause.title.length > CLAUSE_TITLE_LIMIT) list.push(`${label}: o título passa de ${CLAUSE_TITLE_LIMIT} caracteres.`);
      });
    });
    if (form.email.trim() && !/^\S+@\S+$/.test(form.email.trim())) list.push("E-mail da empresa inválido.");
    if (!Number.isInteger(form.validityDays) || form.validityDays < 1 || form.validityDays > 365)
      list.push("A validade deve ficar entre 1 e 365 dias.");
    if (form.signatories.some((s) => !s.name.trim())) list.push("Informe o nome de cada responsável técnico ou remova a linha vazia.");
    return list;
  }, [form, allowed]);

  const hasSealImage = !!settings?.sealDataUrl || !!settings?.inmetroSealDataUrl;
  const missingCompany = !!form && (!form.legalName.trim() || !form.cnpj.trim());

  const sample = useMemo(
    () =>
      form && settings
        ? buildSampleDocument(
            {
              ...form,
              logoDataUrl: settings.logoDataUrl,
              sealDataUrl: settings.sealDataUrl,
              inmetroSealDataUrl: settings.inmetroSealDataUrl,
              sealImageOnly: form.sealImageOnly,
              texts: form.texts[lang],
              signatories: form.signatories.filter((s) => s.name.trim()),
            },
            { language: lang === "en" ? 2 : 1, withAnatel: previewAnatel, withInmetro: previewInmetro },
          )
        : null,
    [form, settings, lang, previewAnatel, previewInmetro],
  );

  const patch = (changes: Partial<SaveProposalDocumentSettingsPayload>) =>
    setForm((current) => (current ? { ...current, ...changes } : current));

  const patchSet = (changes: Partial<DocumentTextSetDto>) =>
    setForm((current) =>
      current ? { ...current, texts: { ...current.texts, [lang]: { ...current.texts[lang], ...changes } } } : current,
    );

  const restoreText = (key: TextField) => {
    if (!settings) return;
    if (!window.confirm("Voltar este texto ao padrão do sistema? O texto atual será perdido (só vale depois de salvar).")) return;
    patchSet({ [key]: settings.defaultTexts[lang][key] });
  };

  const engineers = (usersQuery.data ?? []).filter(
    (user) => user.role === "Engenheiro" && !form?.signatories.some((s) => s.name.trim().toLowerCase() === user.name.trim().toLowerCase()),
  );

  const handleSave = () => {
    if (!form) return;
    saveMutation.mutate({
      ...form,
      signatories: form.signatories.map((s) => ({ name: s.name.trim(), title: s.title.trim(), registration: s.registration.trim() })),
    });
  };

  const handleDiscard = () => {
    if (!settings) return;
    if (!dirty || window.confirm("Descartar as alterações que ainda não foram salvas?")) {
      setForm(toPayload(settings));
      clearFeedback();
    }
  };

  const handleReload = async () => {
    const fresh = await settingsQuery.refetch();
    if (fresh.data) {
      setForm(toPayload(fresh.data));
      setStale(false);
      clearFeedback();
    }
  };

  const busy = saveMutation.isPending || restoreMutation.isPending || logoMutation.isPending || sealMutation.isPending;

  return (
    <AdminLayout title="Modelo da proposta">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Modelo da proposta</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Dados da empresa, logo, selos Anatel e Inmetro, textos-base, cláusulas e responsáveis técnicos que saem no documento (PDF) da proposta.
            Cada proposta guarda uma cópia do modelo na primeira vez que o documento é gerado ou o link é enviado ao cliente,
            então alterar o modelo não muda propostas já enviadas. O comercial pode ajustar as cláusulas de cada proposta
            sem mexer aqui.
          </p>
          {settings && (
            <p className="mt-1 text-xs text-muted-foreground">
              {settings.isSaved
                ? `Versão ${settings.version} · última alteração em ${formatDateTime(settings.updatedAt)} por ${settings.updatedByName || "—"}.`
                : "Ainda não salvo: os textos abaixo são os padrões do sistema."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setHistoryOpen(true)} disabled={!settings?.isSaved} className={secondaryButton}>
            <History className="h-4 w-4" />
            Histórico
          </button>
          <button type="button" onClick={handleDiscard} disabled={!dirty || busy} className={secondaryButton}>
            <Undo2 className="h-4 w-4" />
            Descartar
          </button>
          <button type="button" onClick={handleSave} disabled={!form || !dirty || issues.length > 0 || busy} className={primaryButton}>
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? "Salvando..." : dirty ? "Salvar modelo" : "Salvo"}
          </button>
        </div>
      </div>

      {settingsQuery.isLoading && <p className="text-sm text-muted-foreground">Carregando modelo...</p>}
      {settingsQuery.error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {errorMessage(settingsQuery.error, "Não foi possível carregar o modelo.")}
        </p>
      )}
      {message && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          <span>{error}</span>
          {stale && (
            <button type="button" onClick={handleReload} className={secondaryButton}>
              <RefreshCw className="h-3.5 w-3.5" />
              Recarregar a versão atual
            </button>
          )}
        </div>
      )}
      {missingCompany && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Informe razão social e CNPJ. Sem eles, a equipe comercial não consegue gerar o PDF das propostas.
        </p>
      )}
      {issues.length > 0 && (
        <ul className="mb-4 list-disc rounded-lg border border-red-200 bg-red-50 px-8 py-2 text-sm text-red-600">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}

      {form && sample && settings && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,580px)_1fr]">
          <div ref={containerRef} className="rounded-xl border border-border bg-card p-5">
            <Tabs defaultValue="empresa">
              <TabsList className="mb-5">
                <TabsTrigger value="empresa">Empresa</TabsTrigger>
                <TabsTrigger value="textos">Textos e cláusulas</TabsTrigger>
                <TabsTrigger value="responsaveis">Responsáveis</TabsTrigger>
              </TabsList>

              <TabsContent value="empresa" className="space-y-4">
                <LogoField
                  logoDataUrl={settings.logoDataUrl}
                  busy={busy}
                  uploading={logoMutation.isPending}
                  onUpload={(file) => logoMutation.mutate({ file })}
                  onRemove={() => logoMutation.mutate({})}
                />

                <LogoField
                  logoDataUrl={settings.sealDataUrl}
                  busy={busy}
                  uploading={sealUploading("anatel")}
                  onUpload={(file) => sealMutation.mutate({ kind: "anatel", file })}
                  onRemove={() => sealMutation.mutate({ kind: "anatel" })}
                  title="Selo Anatel"
                  hint="PNG ou JPG · ajustado automaticamente"
                  uploadLabel="Enviar selo"
                  removeLabel="Remover selo"
                  confirmRemove="Remover a imagem do selo Anatel do documento?"
                  emptyLabel="Sem selo"
                  alt="Selo Anatel"
                  testId="seal"
                  help="A imagem aparece ao lado de “Selo Anatel”, na lista de entregáveis, só nas propostas que incluem o Selo Anatel. Ela é guardada junto com o texto congelado de cada proposta e não entra no histórico de versões."
                />

                <LogoField
                  logoDataUrl={settings.inmetroSealDataUrl}
                  busy={busy}
                  uploading={sealUploading("inmetro")}
                  onUpload={(file) => sealMutation.mutate({ kind: "inmetro", file })}
                  onRemove={() => sealMutation.mutate({ kind: "inmetro" })}
                  title="Selo Inmetro"
                  hint="PNG ou JPG · ajustado automaticamente"
                  uploadLabel="Enviar selo"
                  removeLabel="Remover selo"
                  confirmRemove="Remover a imagem do selo Inmetro do documento?"
                  emptyLabel="Sem selo"
                  alt="Selo Inmetro"
                  testId="inmetro-seal"
                  help="A imagem aparece ao lado de “Selo Inmetro”, na lista de entregáveis, só nas propostas que incluem o Selo Inmetro. Ela é guardada junto com o texto congelado de cada proposta e não entra no histórico de versões."
                />

                <label className="flex items-start gap-2 rounded-lg border border-border px-4 py-3 text-xs">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-3.5 w-3.5"
                    data-testid="seal-image-only"
                    checked={hasSealImage && form.sealImageOnly}
                    disabled={!hasSealImage || busy}
                    onChange={(event) => patch({ sealImageOnly: event.target.checked })}
                  />
                  <span className={hasSealImage ? "" : "text-muted-foreground"}>
                    Mostrar só a imagem dos selos (sem o texto do selo e o aviso da homologação Anatel)
                    {!hasSealImage && <span className="block text-[11px]">Envie a imagem de ao menos um selo para usar esta opção.</span>}
                  </span>
                </label>

                <label className="block">
                  <Label>Razão social *</Label>
                  <input className={inputClass} value={form.legalName} maxLength={160} onChange={(e) => patch({ legalName: e.target.value })} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <Label>Nome fantasia</Label>
                    <input className={inputClass} value={form.tradeName} maxLength={120} onChange={(e) => patch({ tradeName: e.target.value })} />
                  </label>
                  <label className="block">
                    <Label>CNPJ *</Label>
                    <input className={inputClass} value={form.cnpj} maxLength={18} onChange={(e) => patch({ cnpj: e.target.value })} />
                  </label>
                  <label className="block">
                    <Label>Inscrição estadual</Label>
                    <input className={inputClass} value={form.stateRegistration} maxLength={30} onChange={(e) => patch({ stateRegistration: e.target.value })} />
                  </label>
                  <label className="block">
                    <Label>Telefone</Label>
                    <input className={inputClass} value={form.phone} maxLength={30} onChange={(e) => patch({ phone: e.target.value })} />
                  </label>
                  <label className="block">
                    <Label>E-mail</Label>
                    <input className={inputClass} type="email" value={form.email} maxLength={180} onChange={(e) => patch({ email: e.target.value })} />
                  </label>
                  <label className="block">
                    <Label>Site</Label>
                    <input className={inputClass} value={form.website} maxLength={200} onChange={(e) => patch({ website: e.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <Label>Endereço</Label>
                  <input className={inputClass} value={form.address} maxLength={255} onChange={(e) => patch({ address: e.target.value })} />
                </label>
                <label className="block">
                  <Label hint="Opcional, aparece no cabeçalho">Acreditação / registro do laboratório</Label>
                  <input
                    className={inputClass}
                    value={form.accreditation}
                    maxLength={300}
                    placeholder="Ex.: Laboratório acreditado ABNT NBR ISO/IEC 17025 · Cgcre CRL 0000"
                    onChange={(e) => patch({ accreditation: e.target.value })}
                  />
                </label>
                <label className="block sm:w-64">
                  <Label hint="de 1 a 365">Validade da proposta (dias)</Label>
                  <input
                    className={inputClass}
                    type="number"
                    min={1}
                    max={365}
                    value={Number.isNaN(form.validityDays) ? "" : form.validityDays}
                    onChange={(e) => patch({ validityDays: e.target.value === "" ? Number.NaN : Number(e.target.value) })}
                  />
                </label>
              </TabsContent>

              <TabsContent value="textos" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex rounded-lg border border-border p-0.5 text-xs font-semibold">
                    {(["pt", "en"] as Lang[]).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLang(l)}
                        className={`rounded-md px-3 py-1.5 transition-colors ${lang === l ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                      >
                        {l === "pt" ? "Português" : "Inglês"}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">O idioma da proposta define qual texto sai no documento.</p>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium">Inserir campo onde o cursor estava</p>
                  <div className="flex flex-wrap gap-1.5">
                    {allowed.map((token) => (
                      <button
                        key={token}
                        type="button"
                        title={TOKEN_HELP[token]}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insert(token)}
                        className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] transition-colors hover:bg-accent"
                      >
                        {`{${token}}`}
                      </button>
                    ))}
                  </div>
                </div>

                {TEXT_FIELDS.filter((f) => f.key === "intro").map(({ key, label, help, rows }) => (
                  <TextBlock key={key} label={label} help={help} rows={rows} value={form.texts[lang][key]} onChange={(value) => patchSet({ [key]: value })} onRestore={() => restoreText(key)} />
                ))}

                <ModelClauseEditor
                  clauses={form.texts[lang].clauses}
                  defaults={settings.defaultTexts[lang].clauses}
                  onChange={(clauses) => patchSet({ clauses })}
                />

                {TEXT_FIELDS.filter((f) => f.key !== "intro").map(({ key, label, help, rows }) => (
                  <TextBlock key={key} label={label} help={help} rows={rows} value={form.texts[lang][key]} onChange={(value) => patchSet({ [key]: value })} onRestore={() => restoreText(key)} />
                ))}
              </TabsContent>

              <TabsContent value="responsaveis" className="space-y-4">
                <SignatoriesEditor
                  signatories={form.signatories}
                  engineers={engineers}
                  onChange={(signatories) => patch({ signatories })}
                />
              </TabsContent>
            </Tabs>
          </div>

          <div className="min-w-0 xl:sticky xl:top-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">Como fica no papel (exemplo)</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch checked={previewAnatel} onCheckedChange={setPreviewAnatel} />
                  Com Selo e Certificado Anatel
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch checked={previewInmetro} onCheckedChange={setPreviewInmetro} />
                  Com Selo Inmetro
                </label>
              </div>
            </div>
            <div className="max-h-[calc(100vh-9rem)] overflow-auto rounded-xl border border-border bg-[#e9ebee] p-3">
              <div style={{ zoom: 0.62 }}>
                <ProposalDocument doc={sample} />
              </div>
            </div>
          </div>
        </div>
      )}

      <UnsavedChangesGuard when={dirty} />

      <ModelHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        currentVersion={settings?.isSaved ? settings.version : null}
        hasUnsavedChanges={dirty}
        restoring={restoreMutation.isPending}
        onRestore={(version) => restoreMutation.mutate(version)}
      />
    </AdminLayout>
  );
};

interface TextBlockProps {
  label: string;
  help: string;
  rows: number;
  value: string;
  onChange: (value: string) => void;
  onRestore: () => void;
}

const TextBlock = ({ label, help, rows, value, onChange, onRestore }: TextBlockProps) => (
  <label className="block">
    <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium">
      <span>{label}</span>
      <span className="flex items-center gap-3 font-normal text-muted-foreground">
        <span className={value.length > TEXT_LIMIT ? "text-destructive" : ""}>
          {value.length}/{TEXT_LIMIT}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onRestore();
          }}
          className="inline-flex items-center gap-1 hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" />
          padrão
        </button>
      </span>
    </span>
    <textarea data-token-field className={`${inputClass} resize-y leading-relaxed`} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
    <span className="mt-1 block text-[11px] text-muted-foreground">{help}</span>
  </label>
);

export default ModeloProposta;
