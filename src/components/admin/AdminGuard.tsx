import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import QRCode from 'qrcode';
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { enrollTotpMfa, verifyTotpMfa } from '@/services/authService';
import type { AdminRole } from '@/types/domain';

function MfaEnrollmentGate() {
  const { refreshAuth, signOut } = useAuth();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function startEnroll() {
      setLoading(true);
      setError(null);
      try {
        const enrolled = await enrollTotpMfa('Preto Bulls Admin');
        if (cancelled) return;
        setFactorId(enrolled.id);
        setSecret(enrolled.totp.secret);
        const qr = await QRCode.toDataURL(enrolled.totp.uri, { width: 220, margin: 1 });
        if (!cancelled) setQrDataUrl(qr);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erro ao iniciar configuração MFA.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void startEnroll();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setSubmitting(true);
    setError(null);
    try {
      await verifyTotpMfa(factorId, code, true);
      await refreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: '520px' }}>
        <div className="card">
          <div className="card__body form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-gold-bright)' }}>
              <ShieldCheck size={24} aria-hidden="true" />
              <h1 className="font-heading" style={{ margin: 0, fontSize: '1.25rem' }}>
                Configuração Obrigatória de MFA (TOTP)
              </h1>
            </div>
            <p className="text-muted" style={{ margin: 0 }}>
              Por política de segurança aplicada no banco de dados (AAL2), administradores precisam ativar a
              autenticação em dois fatores com um aplicativo autenticador (Google Authenticator, Authy, 1Password
              ou similar).
            </p>

            {loading ? (
              <p className="text-muted">Gerando chave TOTP segura…</p>
            ) : (
              <>
                {qrDataUrl && (
                  <div style={{ textAlign: 'center', background: '#ffffff', padding: '1rem', borderRadius: '10px', width: 'fit-content', margin: '0 auto' }}>
                    <img src={qrDataUrl} alt="QR Code para configurar MFA TOTP" width={200} height={200} />
                  </div>
                )}

                {secret && (
                  <div className="alert">
                    <span className="text-muted" style={{ fontSize: '0.78rem', display: 'block' }}>
                      Chave manual (se não puder escanear o QR Code):
                    </span>
                    <code style={{ wordBreak: 'break-all', fontSize: '0.92rem' }}>{secret}</code>
                  </div>
                )}

                <form onSubmit={handleVerify} className="form-stack">
                  <div className="field">
                    <label htmlFor="mfa-enroll-code">Código de 6 dígitos *</label>
                    <input
                      id="mfa-enroll-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="000000"
                    />
                  </div>
                  {error && <div className="alert alert--error">{error}</div>}
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Verificando…' : 'Ativar MFA e entrar no painel'}
                  </button>
                </form>
              </>
            )}

            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void signOut()}>
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MfaVerifyGate() {
  const { mfa, refreshAuth, signOut } = useAuth();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const primaryFactor = mfa?.verifiedTotpFactors[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!primaryFactor) return;
    setSubmitting(true);
    setError(null);
    try {
      await verifyTotpMfa(primaryFactor.id, code, false);
      await refreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código MFA inválido.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="card">
          <div className="card__body form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent-gold-bright)' }}>
              <KeyRound size={24} aria-hidden="true" />
              <h1 className="font-heading" style={{ margin: 0, fontSize: '1.25rem' }}>
                Verificação em Dois Fatores (MFA)
              </h1>
            </div>
            <p className="text-muted" style={{ margin: 0 }}>
              Digite o código de 6 dígitos exibido no seu aplicativo autenticador para elevar a sessão ao nível
              AAL2.
            </p>
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="field">
                <label htmlFor="mfa-verify-code">Código autenticador *</label>
                <input
                  id="mfa-verify-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                />
              </div>
              {error && <div className="alert alert--error">{error}</div>}
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Validando…' : 'Confirmar código MFA'}
              </button>
            </form>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void signOut()}>
              Sair
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminGuard({ allowedRoles }: { allowedRoles?: AdminRole[] }) {
  const { loading, session, profile, isConfigured, needsMfaEnrollment, needsMfaVerification } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="section">
        <div className="container" style={{ maxWidth: '640px' }}>
          <div className="alert alert--warning">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldAlert size={18} aria-hidden="true" />
              Supabase não configurado neste ambiente
            </strong>
            <p style={{ marginBottom: 0 }}>
              Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo{' '}
              <code>.env.local</code> (ou nas variáveis do GitHub Actions) e execute as migrações SQL em{' '}
              <code>supabase/migrations/</code> para ativar o painel administrativo seguro.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="section">
        <div className="container">
          <p className="text-muted">Verificando credenciais e nível de segurança da sessão…</p>
        </div>
      </div>
    );
  }

  if (!session || !profile || !profile.is_active) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (needsMfaEnrollment) {
    return <MfaEnrollmentGate />;
  }

  if (needsMfaVerification) {
    return <MfaVerifyGate />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return (
      <div className="alert alert--error">
        <strong>Acesso negado:</strong> sua função ({profile.role}) não possui permissão para este módulo.
      </div>
    );
  }

  return <Outlet />;
}
