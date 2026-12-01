import { useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

const buttonClass =
  "inline-flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-xs font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40";

interface LogoFieldProps {
  /** Imagem atual em data URL, ou vazio. */
  logoDataUrl: string;
  /** Há outra operação em andamento (salvar, restaurar...). */
  busy: boolean;
  uploading: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
  /** Título do cartão. */
  title?: string;
  /** Texto curto à direita do título. */
  hint?: string;
  /** Texto do botão de enviar (ex.: "Enviar logo"); trocar usa "Trocar" no lugar de "Enviar". */
  uploadLabel?: string;
  removeLabel?: string;
  confirmRemove?: string;
  emptyLabel?: string;
  alt?: string;
  /** Texto de ajuda abaixo da imagem. */
  help?: string;
  /** Prefixo dos data-testid (imagem e campo de arquivo). */
  testId?: string;
  /** Conteúdo extra dentro do cartão, abaixo do texto de ajuda (ex.: opções do selo). */
  children?: React.ReactNode;
}

/**
 * Imagem do modelo da proposta (logo da empresa, selo Anatel ou selo Inmetro): prévia, envio e remoção. O envio é na hora,
 * sem esperar o botão de salvar. Sem props de texto, mostra a logo.
 */
const LogoField = ({
  logoDataUrl,
  busy,
  uploading,
  onUpload,
  onRemove,
  title = "Logo da empresa",
  hint = "PNG ou JPG · ajustada automaticamente",
  uploadLabel = "Enviar logo",
  removeLabel = "Remover logo",
  confirmRemove = "Remover a logo do documento?",
  emptyLabel = "Sem logo",
  alt = "Logo da empresa",
  help = "Aparece no cabeçalho do documento. A logo é guardada junto com o texto congelado de cada proposta e não entra no histórico de versões.",
  testId = "logo",
  children,
}: LogoFieldProps) => {
  const fileInput = useRef<HTMLInputElement | null>(null);

  return (
    <div className="rounded-lg border border-border p-4">
      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium">
        <span>{title}</span>
        <span className="whitespace-nowrap font-normal text-muted-foreground">{hint}</span>
      </span>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div className="flex h-20 w-48 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-2">
          {logoDataUrl ? (
            <img src={logoDataUrl} alt={alt} className="max-h-full max-w-full object-contain" data-testid={`model-${testId}`} />
          ) : (
            <span className="text-xs text-muted-foreground">{emptyLabel}</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            data-testid={`${testId}-input`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
          <button type="button" className={buttonClass} disabled={busy} onClick={() => fileInput.current?.click()}>
            <ImagePlus className="h-4 w-4" />
            {uploading ? "Enviando..." : logoDataUrl ? uploadLabel.replace(/^Enviar/, "Trocar") : uploadLabel}
          </button>
          {logoDataUrl && (
            <button type="button" className={buttonClass} disabled={busy} onClick={() => window.confirm(confirmRemove) && onRemove()}>
              <Trash2 className="h-4 w-4" />
              {removeLabel}
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{help}</p>
      {children}
    </div>
  );
};

export default LogoField;
