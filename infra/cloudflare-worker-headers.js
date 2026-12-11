/**
 * Cloudflare Worker — Cabeçalhos HTTP de Segurança para Domínio Próprio (GitHub Pages Proxy)
 *
 * O GitHub Pages não permite configurar cabeçalhos HTTP de resposta customizados.
 * Ao publicar com domínio próprio por trás do Cloudflare, associe este Worker à rota
 * `pretobullskennels.com.br/*` para aplicar HSTS, CSP HTTP completa (incluindo frame-ancestors),
 * X-Content-Type-Options, X-Frame-Options, Referrer-Policy e Permissions-Policy.
 */
export default {
  async fetch(request) {
    const response = await fetch(request);
    const headers = new Headers(response.headers);

    headers.set(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' https://challenges.cloudflare.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob: https://*.supabase.co",
        "media-src 'self' blob: https://*.supabase.co",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com",
        "frame-src https://challenges.cloudflare.com",
        "frame-ancestors 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        'upgrade-insecure-requests',
      ].join('; '),
    );

    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    );

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
