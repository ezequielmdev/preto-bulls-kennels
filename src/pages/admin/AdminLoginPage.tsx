import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { BRAND_CONSTANTS, isSupabaseConfigured } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import { loginAdmin } from '@/services/authService';
import { sanitizeInternalRedirect } from '@/utils/security';

export function AdminLoginPage() {
  const { refreshAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: 'Acesso Administrativo',
    noIndex: true,
  });

  const redirectTarget = sanitizeInternalRedirect(
    (location.state as { from?: string } | null)?.from,
    '/admin',
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError('Backend Supabase não configurado neste ambiente (.env.local).');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin(email, password);
      await refreshAuth();
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Credenciais inválidas.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="card">
          <div className="card__body form-stack">
            <div style={{ textAlign: 'center' }}>
              <img
                src={BRAND_CONSTANTS.defaultLogoPath}
                alt={BRAND_CONSTANTS.brandName}
                className="logo-glow"
                style={{ width: '112px', height: '112px', objectFit: 'contain', margin: '0 auto 0.85rem' }}
              />
              <h1 className="font-display text-metallic" style={{ margin: 0, fontSize: '1.45rem' }}>
                Painel Administrativo
              </h1>
              <p className="text-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
                Acesso exclusivo para gestores autorizados (RBAC + MFA).
              </p>
            </div>

            {!configured && (
              <div className="alert alert--warning">
                Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> para habilitar a
                autenticação real via Supabase Auth.
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-stack">
              <div className="field">
                <label htmlFor="admin-email">E-mail administrativo</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="admin-password">Senha</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <div className="alert alert--error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting || !configured}>
                <Lock size={15} aria-hidden="true" />
                {submitting ? 'Autenticando…' : 'Entrar com segurança'}
              </button>
            </form>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
              <Link to="/admin/recuperar-senha" style={{ color: 'var(--accent-gold-bright)' }}>
                Esqueci minha senha
              </Link>
              <Link to="/" className="text-muted">
                Voltar ao site
              </Link>
            </div>

            <div className="alert" style={{ fontSize: '0.8rem', marginBottom: 0 }}>
              <ShieldCheck size={14} style={{ display: 'inline', marginRight: '0.35rem' }} aria-hidden="true" />
              Cadastro público desativado. Novos administradores são provisionados exclusivamente por
              Superadministradores ou processo seguro no servidor.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
