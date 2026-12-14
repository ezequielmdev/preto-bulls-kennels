import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Facebook, Instagram, MapPin, MessageCircle, Youtube } from 'lucide-react';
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
          <div className="footer-brand">
            <div className="footer-brand__head">
              <img src={logoSrc} alt={settings.brand_name} className="footer-brand__logo" />
              <div>
                <div className="brand-lockup__name text-metallic">{settings.brand_name}</div>
                <div className="brand-lockup__loc">{settings.location_label}</div>
              </div>
            </div>
            <p className="footer-brand__bio text-muted">
              {settings.subtitle}. Criação especializada em Pit Monster com foco em bem-estar animal e
              transparência.
            </p>
            <div className="footer-brand__pills">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-pill footer-pill--wa"
              >
                <MessageCircle size={15} aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={BRAND_CONSTANTS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-pill footer-pill--ig"
              >
                <Instagram size={15} aria-hidden="true" />
                {settings.instagram_handle}
              </a>
              <a
                href={BRAND_CONSTANTS.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-pill footer-pill--yt"
              >
                <Youtube size={15} aria-hidden="true" />
                YouTube
              </a>
              <a
                href={BRAND_CONSTANTS.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-pill footer-pill--fb"
              >
                <Facebook size={15} aria-hidden="true" />
                Facebook
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">Navegação</h2>
            <ul className="footer-links">
              <li><Link to="/filhotes">Filhotes disponíveis</Link></li>
              <li><Link to="/plantel">Nosso Plantel</Link></li>
              <li><Link to="/ninhadas">Ninhadas</Link></li>
              <li><Link to="/reserva">Reserva de Filhote</Link></li>
              <li><Link to="/galeria">Galeria de fotos</Link></li>
              <li><Link to="/depoimentos">Depoimentos reais</Link></li>
              <li><Link to="/contato">Fale conosco</Link></li>
            </ul>
          </div>

          <div className="footer-col">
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
                  className="footer-link-btn"
                >
                  Preferências de Cookies
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-col footer-col--contact">
            <h2 className="footer-title">Atendimento</h2>
            <ul className="footer-links footer-contact-list">
              <li onClick={handleSecretAdminTap} className="footer-contact-row">
                <MapPin size={16} className="footer-contact-icon" aria-hidden="true" />
                <span>{settings.location_label}</span>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="footer-contact-row footer-contact-row--link"
                >
                  <MessageCircle size={16} className="footer-contact-icon footer-contact-icon--wa" aria-hidden="true" />
                  <span>WhatsApp: {BRAND_CONSTANTS.whatsappDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND_CONSTANTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="footer-contact-row footer-contact-row--link"
                >
                  <Instagram size={16} className="footer-contact-icon" aria-hidden="true" />
                  <span>{settings.instagram_handle}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND_CONSTANTS.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="footer-contact-row footer-contact-row--link"
                >
                  <Youtube size={16} className="footer-contact-icon footer-contact-icon--yt" aria-hidden="true" />
                  <span>YouTube: {BRAND_CONSTANTS.youtubeHandle}</span>
                </a>
              </li>
              <li>
                <a
                  href={BRAND_CONSTANTS.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="footer-contact-row footer-contact-row--link"
                >
                  <Facebook size={16} className="footer-contact-icon footer-contact-icon--fb" aria-hidden="true" />
                  <span>Facebook: {BRAND_CONSTANTS.facebookHandle}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} {settings.brand_name}. Todos os direitos reservados.
          </span>
          <span>
            Desenvolvido por{' '}
            <a
              href="https://www.instagram.com/ezequiel.marquesc/"
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              className="footer-credit-link"
            >
              <Instagram size={13} aria-hidden="true" />
              @ezequiel.marquesc
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
