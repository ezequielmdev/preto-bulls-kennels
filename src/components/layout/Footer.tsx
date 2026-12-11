import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Instagram, MapPin, MessageCircle } from 'lucide-react';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

const ADMIN_UNLOCK_CLICKS = 7;
const ADMIN_UNLOCK_WINDOW_MS = 3500;

export function Footer() {
  const { settings, openCookieModal } = useSite();
  const navigate = useNavigate();
  const clickTimestampsRef = useRef<number[]>([]);

  const whatsappUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);
  const logoSrc = settings.logo_url || BRAND_CONSTANTS.defaultLogoPath;
  const year = new Date().getFullYear();

  function handleSecretAdminTap() {
    const now = Date.now();
    const recent = clickTimestampsRef.current.filter((t) => now - t <= ADMIN_UNLOCK_WINDOW_MS);
    recent.push(now);
    clickTimestampsRef.current = recent;

    if (recent.length >= ADMIN_UNLOCK_CLICKS) {
      clickTimestampsRef.current = [];
      navigate('/admin');
    }
  }

  return (
    <footer className="site-footer" onCopy={(e) => e.preventDefault()}>
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-lockup" style={{ marginBottom: '0.85rem' }}>
              <img src={logoSrc} alt={settings.brand_name} className="brand-lockup__logo" />
              <div>
                <div className="brand-lockup__name text-metallic">{settings.brand_name}</div>
                <div className="brand-lockup__loc">{settings.location_label}</div>
              </div>
            </div>
            <p className="text-muted" style={{ fontSize: '0.9rem', margin: 0 }}>
              {settings.subtitle}. Criação especializada em Pit Monster com foco em bem-estar animal e
              transparência.
            </p>
          </div>

          <div>
            <h2 className="footer-title">Navegação</h2>
            <ul className="footer-links">
              <li><Link to="/filhotes">Filhotes disponíveis</Link></li>
              <li><Link to="/adultos">Cães adultos</Link></li>
              <li><Link to="/ninhadas">Ninhadas</Link></li>
              <li><Link to="/galeria">Galeria de fotos</Link></li>
              <li><Link to="/depoimentos">Depoimentos reais</Link></li>
              <li><Link to="/contato">Fale conosco</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="footer-title">Privacidade &amp; LGPD</h2>
            <ul className="footer-links">
              <li><Link to="/politica-de-privacidade">Política de Privacidade</Link></li>
              <li><Link to="/politica-de-cookies">Política de Cookies</Link></li>
              <li><Link to="/termos-de-uso">Termos de Uso</Link></li>
              <li><Link to="/privacidade/solicitacao">Direitos do Titular (LGPD)</Link></li>
              <li>
                <button
                  type="button"
                  onClick={openCookieModal}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'inherit',
                    textAlign: 'left',
                  }}
                >
                  Preferências de Cookies
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-title">Atendimento</h2>
            <ul className="footer-links">
              <li
                onClick={handleSecretAdminTap}
                style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', userSelect: 'none' }}
              >
                <MapPin size={15} aria-hidden="true" />
                <span>{settings.location_label}</span>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>WhatsApp: {BRAND_CONSTANTS.whatsappDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND_CONSTANTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Instagram size={15} aria-hidden="true" />
                  <span>{settings.instagram_handle}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} {settings.brand_name}. Todos os direitos reservados.
          </span>
          <span>Porto Alegre – RS • Criação Responsável de Pit Monster</span>
        </div>
      </div>
    </footer>
  );
}
