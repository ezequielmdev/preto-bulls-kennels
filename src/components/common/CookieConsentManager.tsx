import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, SlidersHorizontal, X } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';

export function CookieConsentManager() {
  const { cookiePrefs, cookieModalOpen, openCookieModal, closeCookieModal, updateCookiePrefs } = useSite();
  // Nunca utilizar caixas previamente marcadas para consentimento não essencial
  const [analytics, setAnalytics] = useState(cookiePrefs?.analytics ?? false);
  const [preferences, setPreferences] = useState(cookiePrefs?.preferences ?? false);

  const handleOpenCustomize = () => {
    setAnalytics(cookiePrefs?.analytics ?? false);
    setPreferences(cookiePrefs?.preferences ?? false);
    openCookieModal();
  };

  return (
    <>
      {!cookiePrefs && !cookieModalOpen && (
        <aside className="cookie-banner" role="region" aria-label="Preferências de privacidade e cookies">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <Shield size={22} style={{ color: 'var(--accent-gold-bright)', flexShrink: 0, marginTop: '0.15rem' }} aria-hidden="true" />
            <div>
              <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
                Sua privacidade é prioridade (LGPD)
              </strong>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                Utilizamos apenas cookies estritamente essenciais para segurança e funcionamento do site.
                Nenhuma ferramenta de analytics ou publicidade não essencial é carregada sem o seu
                consentimento expresso. Consulte nossa{' '}
                <Link to="/politica-de-cookies" style={{ color: '#93c5fd', textDecoration: 'underline' }}>
                  Política de Cookies
                </Link>{' '}
                e{' '}
                <Link to="/politica-de-privacidade" style={{ color: '#93c5fd', textDecoration: 'underline' }}>
                  Política de Privacidade
                </Link>
                .
              </p>
              <div className="cookie-banner__actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => updateCookiePrefs({ analytics: true, preferences: true })}
                >
                  Aceitar todos
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => updateCookiePrefs({ analytics: false, preferences: false })}
                >
                  Rejeitar não essenciais
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleOpenCustomize}>
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  Personalizar preferências
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {cookieModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cookie-modal-title">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 id="cookie-modal-title" className="font-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                Personalizar Preferências de Cookies
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Fechar preferências de cookies"
                onClick={closeCookieModal}
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-muted" style={{ fontSize: '0.9rem', marginTop: 0 }}>
              Escolha quais categorias de cookies deseja autorizar. Você pode alterar ou revogar sua escolha a
              qualquer momento no rodapé do site.
            </p>

            <div className="form-stack" style={{ marginTop: '1.1rem' }}>
              <div className="alert">
                <strong>Cookies Estritamente Essenciais (Sempre ativos)</strong>
                <p className="text-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.84rem' }}>
                  Necessários para navegação básica, proteção anti-bot e registro da sua escolha de privacidade.
                </p>
              </div>

              <label className="checkbox-row alert" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={preferences}
                  onChange={(e) => setPreferences(e.target.checked)}
                />
                <span>
                  <strong>Cookies de Preferências (Opcional)</strong>
                  <span className="text-muted" style={{ display: 'block', fontSize: '0.84rem' }}>
                    Lembram filtros de visualização escolhidos durante sua visita.
                  </span>
                </span>
              </label>

              <label className="checkbox-row alert" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                />
                <span>
                  <strong>Cookies de Medição / Analytics (Opcional)</strong>
                  <span className="text-muted" style={{ display: 'block', fontSize: '0.84rem' }}>
                    Atualmente não há ferramentas de publicidade de terceiros instaladas; se métricas agregadas
                    forem ativadas no futuro, respeitarão estritamente esta opção.
                  </span>
                </span>
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.4rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => updateCookiePrefs({ analytics: false, preferences: false })}
              >
                Rejeitar não essenciais
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => updateCookiePrefs({ analytics, preferences })}
              >
                Salvar preferências
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
