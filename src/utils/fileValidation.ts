export interface FileValidationResult {
  valid: boolean;
  detectedMime?: string;
  extension?: string;
  error?: string;
}

const IMAGE_LIMIT_BYTES = 10 * 1024 * 1024; // 10 MB
const VIDEO_LIMIT_BYTES = 15 * 1024 * 1024; // 15 MB
const PRIVATE_DOC_LIMIT_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_FILES_PER_BATCH = 10;

const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const ALLOWED_VIDEO_EXTENSIONS = new Set(['mp4', 'webm']);
const ALLOWED_DOCUMENT_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf']);

/**
 * Verifica a assinatura binária real (magic bytes) do arquivo.
 * Impede uploads disfarçados apenas pela extensão ou header Content-Type falsificado.
 */
export function detectMimeFromMagicBytes(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  // MP4: .... "ftyp"
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { mime: 'video/mp4', ext: 'mp4' };
  }

  // WEBM / EBML: 1A 45 DF A3
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return { mime: 'video/webm', ext: 'webm' };
  }

  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { mime: 'application/pdf', ext: 'pdf' };
  }

  return null;
}

/**
 * Valida documentos privados (RG/CPF/CNH e Comprovante de Residência) enviados na reserva.
 * Permite apenas JPG, PNG, WebP ou PDF legítimos verificados por magic bytes (máx. 8 MB).
 */
export async function validatePrivateDocumentFile(file: File): Promise<FileValidationResult> {
  const fileName = file.name || '';
  const parts = fileName.split('.');
  const rawExt = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';

  if (!ALLOWED_DOCUMENT_EXTENSIONS.has(rawExt)) {
    return {
      valid: false,
      error: 'Formato não permitido. Envie foto (JPG, PNG, WebP) ou PDF do documento.',
    };
  }

  if (file.size <= 0 || file.size > PRIVATE_DOC_LIMIT_BYTES) {
    return {
      valid: false,
      error: 'O documento deve ter no máximo 8 MB.',
    };
  }

  const headerSlice = await file.slice(0, 16).arrayBuffer();
  const signature = detectMimeFromMagicBytes(new Uint8Array(headerSlice));

  if (!signature || (!signature.mime.startsWith('image/') && signature.mime !== 'application/pdf')) {
    return {
      valid: false,
      error: 'Arquivo inválido. Envie uma foto nítida (JPG, PNG, WebP) ou arquivo PDF válido.',
    };
  }

  return {
    valid: true,
    detectedMime: signature.mime,
    extension: signature.ext,
  };
}

export async function validateMediaFile(
  file: File,
  allowVideo = false,
): Promise<FileValidationResult> {
  const fileName = file.name || '';
  const parts = fileName.split('.');
  const rawExt = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';

  const isAllowedExt =
    ALLOWED_IMAGE_EXTENSIONS.has(rawExt) || (allowVideo && ALLOWED_VIDEO_EXTENSIONS.has(rawExt));

  if (!isAllowedExt) {
    return {
      valid: false,
      error: allowVideo
        ? 'Formato não permitido. Envie apenas JPG, PNG, WebP, MP4 ou WebM.'
        : 'Formato não permitido. Envie apenas imagens JPG, PNG ou WebP.',
    };
  }

  const maxBytes = ALLOWED_VIDEO_EXTENSIONS.has(rawExt) ? VIDEO_LIMIT_BYTES : IMAGE_LIMIT_BYTES;
  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      error: `Arquivo excede o limite permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }

  const headerSlice = await file.slice(0, 16).arrayBuffer();
  const signature = detectMimeFromMagicBytes(new Uint8Array(headerSlice));

  if (!signature) {
    return {
      valid: false,
      error: 'Assinatura binária inválida. O arquivo não corresponde a uma mídia válida.',
    };
  }

  if (!allowVideo && signature.mime.startsWith('video/')) {
    return { valid: false, error: 'Vídeos não são permitidos neste campo.' };
  }

  if (file.type && file.type !== signature.mime && !(file.type === 'image/jpg' && signature.mime === 'image/jpeg')) {
    return {
      valid: false,
      error: 'Tipo MIME divergente da assinatura real do arquivo.',
    };
  }

  return {
    valid: true,
    detectedMime: signature.mime,
    extension: signature.ext,
  };
}

/**
 * Comprime e redimensiona imagens no navegador (remove metadados EXIF/GPS por privacidade LGPD
 * e otimiza o carregamento no catálogo).
 */
export async function optimizeImageForUpload(
  file: File,
  maxDimension = 1600,
  quality = 0.84,
): Promise<{ blob: Blob; mime: string; ext: string }> {
  const validation = await validateMediaFile(file, false);
  if (!validation.valid || !validation.detectedMime || !validation.extension) {
    throw new Error(validation.error ?? 'Imagem inválida.');
  }

  // Em ambientes sem canvas (ex: jsdom), retorna o próprio arquivo já validado
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    return { blob: file, mime: validation.detectedMime, ext: validation.extension };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return { blob: file, mime: validation.detectedMime, ext: validation.extension };
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const preferredMime = 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((res) => resolve(res), preferredMime, quality),
    );

    if (blob && blob.type === 'image/webp') {
      return { blob, mime: 'image/webp', ext: 'webp' };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((res) => resolve(res), 'image/jpeg', quality),
    );

    if (jpegBlob) {
      return { blob: jpegBlob, mime: 'image/jpeg', ext: 'jpg' };
    }

    return { blob: file, mime: validation.detectedMime, ext: validation.extension };
  } catch {
    return { blob: file, mime: validation.detectedMime, ext: validation.extension };
  }
}
