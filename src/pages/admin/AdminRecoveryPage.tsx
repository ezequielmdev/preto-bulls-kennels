import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '@/hooks/useSeo';
import { requestPasswordRecovery, updateAdminPassword } from '@/services/authService';

export function AdminRecoveryPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'Recuperar Senha Administrativa', noIndex: true });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await requestPasswordRecovery(email);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao solicitar recuperação.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="card">
          <div className="card__body form-stack">
            <h1 className="font-heading" style={{ margin: 0, fontSize: '1.3rem' }}>
              Recuperação Segura de Senha
            </h1>
            {done ? (
              <div className="alert alert--success">
                Se o e-mail informado estiver vinculado a uma conta administrativa ativa, você receberá um link
                seguro de redefinição.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="form-stack">
                <div className="field">
                  <label htmlFor="rec-email">E-mail administrativo</label>
                  <input
                    id="rec-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {error && <div className="alert alert--error">{error}</div>}
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Enviando…' : 'Enviar link de recuperação'}
                </button>
              </form>
            )}
            <Link to="/admin/login" style={{ color: 'var(--accent-gold-bright)', fontSize: '0.86rem' }}>
              Voltar ao login
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AdminResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'Redefinir Senha Administrativa', noIndex: true });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 12) {
      setError('A senha administrativa deve conter no mínimo 12 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('As senhas informadas não conferem.');
      return;
    }

    setSubmitting(true);
    try {
      await updateAdminPassword(password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="card">
          <div className="card__body form-stack">
            <h1 className="font-heading" style={{ margin: 0, fontSize: '1.3rem' }}>
              Definir Nova Senha Forte
            </h1>
            {done ? (
              <div className="alert alert--success">
                Senha atualizada com sucesso.{' '}
                <Link to="/admin/login" style={{ textDecoration: 'underline' }}>
                  Ir para o login
                </Link>
                .
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="form-stack">
                <div className="field">
                  <label htmlFor="new-pwd">Nova senha (mín. 12 caracteres)</label>
                  <input
                    id="new-pwd"
                    type="password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="confirm-pwd">Confirmar nova senha</label>
                  <input
                    id="confirm-pwd"
                    type="password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
                {error && <div className="alert alert--error">{error}</div>}
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Salvando…' : 'Atualizar senha'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
