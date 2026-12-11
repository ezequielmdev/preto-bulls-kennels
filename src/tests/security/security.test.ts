import { describe, expect, it } from 'vitest';
import {
  generateSafeStoragePath,
  isSafeHttpsUrl,
  sanitizeInternalRedirect,
  slugify,
  toSafeUserError,
} from '@/utils/security';
import { detectMimeFromMagicBytes, validateMediaFile } from '@/utils/fileValidation';

function makeFile(bytes: number[], name: string, type: string): File {
  const arr = new Uint8Array(bytes);
  const file = new File([arr], name, { type });
  // Polyfill arrayBuffer em Blob.slice caso necessário no jsdom
  if (typeof file.slice(0, 1).arrayBuffer !== 'function') {
    Object.defineProperty(Blob.prototype, 'arrayBuffer', {
      configurable: true,
      value: function () {
        return new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(this);
        });
      },
    });
  }
  return file;
}

describe('Segurança da Aplicação — OWASP, Uploads, Redirects e Sanitização', () => {
  it('bloqueia URLs perigosas (XSS / javascript: / data: / http inseguro)', () => {
    const jsPayload = ['java', 'script:alert(1)'].join('');
    expect(isSafeHttpsUrl('https://pretobullskennels.com.br')).toBe(true);
    expect(isSafeHttpsUrl(jsPayload)).toBe(false);
    expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpsUrl('http://insecure.example.com')).toBe(false);
    expect(isSafeHttpsUrl('')).toBe(false);
  });

  it('previne Open Redirect em redirecionamentos pós-login', () => {
    const jsPayload = ['java', 'script:alert(1)'].join('');
    expect(sanitizeInternalRedirect('/admin/animais')).toBe('/admin/animais');
    expect(sanitizeInternalRedirect('https://evil.com/phish')).toBe('/admin');
    expect(sanitizeInternalRedirect('//evil.com/phish')).toBe('/admin');
    expect(sanitizeInternalRedirect(jsPayload)).toBe('/admin');
    expect(sanitizeInternalRedirect('/\\evil.com')).toBe('/admin');
  });

  it('previne Path Traversal em slugs e caminhos de Storage', () => {
    expect(slugify('../../etc/passwd')).toBe('etc-passwd');
    expect(slugify('Thor Pit Monster!')).toBe('thor-pit-monster');

    const path = generateSafeStoragePath('animals', 'webp');
    expect(path).toMatch(/^animals\/\d{4}-\d{2}\/[a-z0-9-]+\.webp$/);
    expect(path).not.toContain('..');
    expect(() => generateSafeStoragePath('animals', 'php')).toThrow();
    expect(() => generateSafeStoragePath('animals', 'svg')).toThrow();
  });

  it('valida assinatura binária real (magic bytes) e rejeita arquivos maliciosos disfarçados', async () => {
    // JPEG válido
    const validJpeg = makeFile(
      [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01],
      'cao.jpg',
      'image/jpeg',
    );
    const jpegCheck = await validateMediaFile(validJpeg, false);
    expect(jpegCheck.valid).toBe(true);
    expect(jpegCheck.detectedMime).toBe('image/jpeg');

    // PNG válido
    const validPng = makeFile(
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52],
      'logo.png',
      'image/png',
    );
    const pngCheck = await validateMediaFile(validPng, false);
    expect(pngCheck.valid).toBe(true);
    expect(pngCheck.detectedMime).toBe('image/png');

    // HTML/XSS disfarçado de .jpg
    const fakeJpgBytes = Array.from(new TextEncoder().encode('<script>alert(1)</script>'));
    const fakeJpg = makeFile(fakeJpgBytes, 'malicioso.jpg', 'image/jpeg');
    const fakeCheck = await validateMediaFile(fakeJpg, false);
    expect(fakeCheck.valid).toBe(false);

    // SVG bloqueado (risco de XSS armazenado)
    const svgBytes = Array.from(new TextEncoder().encode('<svg onload="alert(1)"></svg>'));
    const svgFile = makeFile(svgBytes, 'payload.svg', 'image/svg+xml');
    const svgCheck = await validateMediaFile(svgFile, false);
    expect(svgCheck.valid).toBe(false);

    // MIME divergente da assinatura real (PNG renomeado como JPEG)
    const mismatch = makeFile(
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52],
      'falso.jpg',
      'image/jpeg',
    );
    const mismatchCheck = await validateMediaFile(mismatch, false);
    expect(mismatchCheck.valid).toBe(false);

    // Magic bytes de executável Windows (MZ)
    expect(detectMimeFromMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
  });

  it('oculta detalhes internos de SQL/stack em mensagens de erro ao usuário', () => {
    const safe = toSafeUserError(new Error('ERROR: relation postgres internal select * from secret stack trace'));
    expect(safe).not.toContain('postgres');
    expect(safe).not.toContain('select');
  });
});
