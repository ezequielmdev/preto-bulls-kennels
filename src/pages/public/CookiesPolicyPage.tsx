import { SlidersHorizontal } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';

export function CookiesPolicyPage() {
  const { settings, cookiePrefs, openCookieModal } = useSite();

  useSeo({
    title: 'Política de Cookies',
    description: `Política de Cookies e tecnologias de rastreamento da ${settings.brand_name}.`,
  });

  return (
    <section className="section">
      <div className="container prose">
        <span className="eyebrow">Transparência &amp; Controle</span>
        <h1 className="section-title text-metallic">Política de Cookies</h1>

        <p>
          A {settings.brand_name} respeita sua privacidade e aplica o princípio de privacidade desde a concepção
          (Privacy by Design). Não carregamos scripts de publicidade ou analytics de terceiros sem seu
          consentimento prévio e explícito.
        </p>

        <h2>1. Categorias Utilizadas</h2>
        <ul>
          <li>
            <strong>Estritamente Essenciais:</strong> indispensáveis para o funcionamento básico da interface,
            armazenamento da sua escolha de cookies, proteção anti-bot em formulários e sessão autenticada na
            área administrativa (exclusiva para gestores).
          </li>
          <li>
            <strong>Preferências (Opcional):</strong> destinados a recordar ajustes de navegação caso você
            autorize.
          </li>
          <li>
            <strong>Medição / Analytics (Opcional):</strong> permanecem desativados por padrão. A simples
            navegação no site não é considerada consentimento.
          </li>
        </ul>

        <h2>2. Sua Escolha Atual</h2>
        <div className="alert alert--info">
          {cookiePrefs ? (
            <ul style={{ margin: 0 }}>
              <li>Essenciais: <strong>Ativos (obrigatórios)</strong></li>
              <li>Preferências: <strong>{cookiePrefs.preferences ? 'Autorizados' : 'Rejeitados'}</strong></li>
              <li>Analytics: <strong>{cookiePrefs.analytics ? 'Autorizados' : 'Rejeitados'}</strong></li>
            </ul>
          ) : (
            <p style={{ margin: 0 }}>Você ainda não registrou sua preferência de cookies.</p>
          )}
        </div>

        <p style={{ marginTop: '1.25rem' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCookieModal}>
            <SlidersHorizontal size={15} aria-hidden="true" />
            Alterar Preferências de Cookies
          </button>
        </p>
      </div>
    </section>
  );
}
