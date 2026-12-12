import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ClipboardList,
  Dog,
  ExternalLink,
  FileText,
  Images,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  PawPrint,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BRAND_CONSTANTS } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { LABELS } from '@/utils/format';

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/reservas', label: 'Reservas', icon: CalendarCheck },
    { to: '/admin/animais', label: 'Animais / Plantel', icon: Dog },
    { to: '/admin/ninhadas', label: 'Ninhadas', icon: PawPrint },
    { to: '/admin/galeria', label: 'Fotografias / Galeria', icon: Images },
    { to: '/admin/depoimentos', label: 'Depoimentos', icon: MessageSquareQuote },
    { to: '/admin/conteudo', label: 'Conteúdo Institucional', icon: FileText },
    { to: '/admin/lgpd', label: 'LGPD & Contatos', icon: ShieldCheck },
    ...(profile?.role === 'super_admin'
      ? [{ to: '/admin/usuarios', label: 'Usuários Admin', icon: Users }]
      : []),
    { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
    { to: '/admin/seguranca', label: 'Segurança & MFA', icon: Lock },
    { to: '/admin/auditoria', label: 'Auditoria', icon: ClipboardList },
  ];

  async function handleLogout() {
    await signOut('local');
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={drawerOpen ? 'Fechar menu administrativo' : 'Abrir menu administrativo'}
            onClick={() => setDrawerOpen((o) => !o)}
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <img
            src={BRAND_CONSTANTS.defaultLogoPath}
            alt={BRAND_CONSTANTS.brandName}
            style={{ width: 38, height: 38, objectFit: 'contain', flexShrink: 0 }}
          />
          <div>
            <strong className="font-display text-metallic" style={{ fontSize: '0.98rem' }}>
              PRETO BULLS CMS
            </strong>
            {profile && (
              <span className="text-muted" style={{ display: 'block', fontSize: '0.75rem' }}>
                {profile.display_name} • {LABELS.role[profile.role]}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Link to="/" className="btn btn-secondary btn-sm">
            <ExternalLink size={14} aria-hidden="true" />
            Ver site
          </Link>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => void handleLogout()}>
            <LogOut size={14} aria-hidden="true" />
            Sair
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="mobile-drawer" style={{ borderBottom: '1px solid rgba(148,163,184,0.16)' }}>
          <nav aria-label="Menu administrativo mobile">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className="admin-nav-link"
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      )}

      <div className="admin-body">
        <aside className="admin-sidebar" aria-label="Menu administrativo">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className="admin-nav-link">
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
