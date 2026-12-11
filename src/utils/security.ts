import { BRAND_CONSTANTS } from '@/config/env';

/**
 * Normaliza texto para slug amigável de URL (/animais/nome-do-cao).
 * Previne Path Traversal e caracteres perigosos.
 */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

/**
 * Remove caracteres de controle e espaços excessivos de entradas de texto.
 */
export function sanitizeText(value: string, maxLength = 2000): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Valida que uma URL externa usa estritamente HTTPS (bloqueia javascript:, data:, vbscript:, etc.).
 */
export function isSafeHttpsUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Valida redirecionamentos internos (previne Open Redirect).
 */
export function sanitizeInternalRedirect(path: string | null | undefined, fallback = '/admin'): string {
  if (!path) return fallback;
  const trimmed = path.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('://') ||
    /javascript:/i.test(trimmed) ||
    trimmed.includes('\\')
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Gera nome de arquivo aleatório seguro para armazenamento em nuvem (impede Path Traversal e colisões).
 */
export function generateSafeStoragePath(
  folder: 'animals' | 'litters' | 'gallery' | 'testimonials' | 'brand',
  extension: string,
): string {
  const safeExt = extension.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'pdf'].includes(safeExt)) {
    throw new Error('Extensão de arquivo não permitida.');
  }
  const randomId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return `${folder}/${ym}/${randomId}.${safeExt}`;
}

/**
 * Sanitiza mensagens de erro antes de exibi-las ao usuário (nunca expõe detalhes internos ou SQL).
 */
export function toSafeUserError(error: unknown, fallback = 'Não foi possível concluir a operação.'): string {
  if (!error) return fallback;
  const message =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof error === 'object' && 'message' in error && typeof (error as { message: unknown }).message === 'string'
          ? (error as { message: string }).message
          : '';

  if (!message) return fallback;
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials') || lower.includes('email not confirmed')) {
    return 'E-mail ou senha inválidos, ou conta ainda não confirmada.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Acesso negado pelas políticas de segurança do servidor. Verifique sua autenticação e MFA.';
  }
  if (lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return 'Já existe um registro com este identificador ou URL amigável (slug).';
  }
  if (lower.includes('jwt') || lower.includes('session')) {
    return 'Sua sessão expirou. Faça login novamente.';
  }
  if (lower.includes('supabase não configurado')) {
    return message;
  }
  if (message.length <= 160 && !lower.includes('select ') && !lower.includes('postgres') && !lower.includes('stack')) {
    return message;
  }
  return fallback;
}

/**
 * Construtores oficiais de links do WhatsApp com mensagens pré-preenchidas.
 */
export function buildWhatsAppUrl(message: string, phoneNumber: string = BRAND_CONSTANTS.whatsappNumber): string {
  const digits = phoneNumber.replace(/\D/g, '') || BRAND_CONSTANTS.whatsappNumber;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_MESSAGES = {
  general: () => 'Olá! Conheci a Preto Bulls Kennels pelo site e gostaria de saber mais informações.',
  puppy: (name: string) => `Olá! Tenho interesse no filhote ${name} e gostaria de receber mais informações.`,
  adult: (name: string) => `Olá! Tenho interesse no cão ${name} e gostaria de conversar.`,
  litter: (name: string) => `Olá! Gostaria de saber mais sobre a ninhada ${name}.`,
} as const;
