import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, MessageCircle, Shield, X } from 'lucide-react';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

const NAV_LINKS = [
  { to: '/', label: 'Início', end: true },
  { to: '/filhotes', label: 'Filhotes' },
  { to: '/adultos', label: 'Adultos' },
  { to: '/ninhadas', label: 'Ninhadas' },
  { to: '/galeria', label: 'Galeria' },
  { to: '/depoimentos', label: 'Depoimentos' },
  { to: '/contato', label: 'Contato' },
];

export function Header() {
  const { settings } = useSite();
  const [menuOpen, setMenuOpen] = useState(false);

  const logoSrc = settings.logo_url || BRAND_CONSTANTS.defaultLogoPath;
  const whatsappUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  return (
    <header className="site-header">
      <a href="#conteudo-principal" className="skip-link">
        Pular para o conteúdo principal
      </a>
      <div className="container site-header__inner">
        <Link to="/" className="brand-lockup" onClick={() => setMenuOpen(false)}>
          <img
            src={logoSrc}
            alt={`Logotipo ${settings.brand_name}`}
            className="brand-lockup__logo"
          />
          <span>
            <span className="brand-lockup__name text-metallic">{settings.brand_name}</span>
            <span className="brand-lockup__loc">{settings.location_label}</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Navegação principal">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            <MessageCircle size={15} aria-hidden="true" />
            WhatsApp
          </a>
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={menuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-nav-drawer" className="mobile-drawer">
          <nav aria-label="Navegação mobile">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ marginTop: '0.5rem' }}
            >
              <MessageCircle size={16} aria-hidden="true" />
              Falar no WhatsApp
            </a>
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.35rem' }}
            >
              <Shield size={15} aria-hidden="true" />
              Área Administrativa
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
