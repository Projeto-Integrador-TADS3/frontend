/** Limites da logo e dos selos no documento. A API aceita até 256 KB; o front reduz a imagem antes de enviar. */
export const LOGO_MAX_WIDTH = 600;
export const LOGO_MAX_HEIGHT = 200;
/** O selo é quase quadrado: cabe numa caixa de 400×400. */
export const SEAL_MAX_WIDTH = 400;
export const SEAL_MAX_HEIGHT = 400;
export const LOGO_MAX_BYTES = 240 * 1024;
export const LOGO_ACCEPTED_TYPES = ["image/png", "image/jpeg"] as const;

/** Maior tamanho que cabe na caixa sem distorcer e sem ampliar. */
export const fitWithin = (width: number, height: number, maxWidth: number, maxHeight: number) => {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};

export const isAcceptedLogoType = (type: string) => (LOGO_ACCEPTED_TYPES as readonly string[]).includes(type);

const loadImage = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler a imagem. Envie um arquivo PNG ou JPG válido."));
    };
    image.src = url;
  });

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível preparar a imagem."))), type, quality),
  );

export interface ImagePreparation {
  maxWidth: number;
  maxHeight: number;
  /** Nome do arquivo enviado, sem extensão. */
  baseName: string;
  /** Sujeito das mensagens de erro, por exemplo "A logo" ou "O selo". */
  subject: string;
}

/**
 * Reduz a imagem para caber na caixa informada e no limite de tamanho, mantendo PNG com transparência
 * ou JPG conforme o arquivo original. Devolve o arquivo pronto para enviar.
 */
export const prepareImage = async (
  file: File,
  { maxWidth, maxHeight, baseName, subject }: ImagePreparation,
): Promise<{ blob: Blob; fileName: string }> => {
  if (!isAcceptedLogoType(file.type)) {
    throw new Error(`${subject} deve ser uma imagem PNG ou JPG.`);
  }

  const image = await loadImage(file);
  const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
  let { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, maxWidth, maxHeight);
  if (width === 0) throw new Error("A imagem está vazia.");

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a imagem neste navegador.");
    if (outputType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    const blob = await toBlob(canvas, outputType, 0.9);
    if (blob.size <= LOGO_MAX_BYTES) {
      return { blob, fileName: `${baseName}.${outputType === "image/png" ? "png" : "jpg"}` };
    }
    width = Math.max(1, Math.round(width * 0.8));
    height = Math.max(1, Math.round(height * 0.8));
  }

  throw new Error(`${subject} ficou grande demais mesmo reduzida. Use uma imagem mais simples.`);
};

/** Logo da empresa: até 600×200. */
export const prepareLogo = (file: File) =>
  prepareImage(file, { maxWidth: LOGO_MAX_WIDTH, maxHeight: LOGO_MAX_HEIGHT, baseName: "logo", subject: "A logo" });

/** Selo Anatel: até 400×400. */
export const prepareSeal = (file: File) =>
  prepareImage(file, { maxWidth: SEAL_MAX_WIDTH, maxHeight: SEAL_MAX_HEIGHT, baseName: "selo", subject: "O selo" });

/** Selo Inmetro: mesma caixa do selo Anatel (400×400). */
export const prepareInmetroSeal = (file: File) =>
  prepareImage(file, { maxWidth: SEAL_MAX_WIDTH, maxHeight: SEAL_MAX_HEIGHT, baseName: "selo-inmetro", subject: "O selo do Inmetro" });
