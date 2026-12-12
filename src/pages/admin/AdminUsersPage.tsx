import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LogOut, UserPlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import {
  fetchAdminUsers,
  inviteAdminUser,
  revokeAdminUserSessions,
  updateAdminUserRole,
} from '@/services/adminApi';
import type { AdminProfile, AdminRole } from '@/types/domain';
import { formatDateTimePtBr, LABELS } from '@/utils/format';

export function AdminUsersPage() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [inviting, setInviting] = useState(false);

  useSeo({ title: 'Usuários Administrativos (RBAC)', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await fetchAdminUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar administradores.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setInviting(true);
    try {
      await inviteAdminUser({ email, displayName, role });
      setEmail('');
      setDisplayName('');
      setRole('editor');
      setFeedback('Convite administrativo seguro enviado com sucesso (MFA obrigatório no primeiro acesso).');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao convidar administrador.');
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleUpdate(u: AdminProfile, nextRole: AdminRole, isActive: boolean) {
    setError(null);
    try {
      await updateAdminUserRole({
        targetUserId: u.id,
        role: nextRole,
        isActive,
        mfaEnforced: u.mfa_enforced,
      });
      setFeedback(`Permissões de ${u.display_name} atualizadas.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar permissões.');
    }
  }

  async function handleRevoke(u: AdminProfile) {
    setError(null);
    try {
      await revokeAdminUserSessions(u.id);
      setFeedback(`Todas as sessões ativas de ${u.display_name} foram revogadas.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao revogar sessões.');
    }
  }

  if (profile?.role !== 'super_admin') {
    return (
      <div className="alert alert--error">
        Acesso restrito a Superadministradores (validado também no backend via RLS e Edge Function).
      </div>
    );
  }

  return (
    <div className="form-stack">
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        Usuários Administrativos &amp; Controle de Permissões (RBAC)
      </h1>

      {feedback && <div className="alert alert--success">{feedback}</div>}
      {error && <div className="alert alert--error">{error}</div>}

      <div className="card">
        <div className="card__body">
          <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.05rem' }}>
            Provisionar Novo Administrador (Convite Seguro)
          </h2>
          <form onSubmit={handleInvite} className="form-stack">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="usr-name">Nome *</label>
                <input id="usr-name" type="text" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="usr-email">E-mail corporativo *</label>
                <input id="usr-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="usr-role">Função RBAC *</label>
                <select id="usr-role" value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>
                  <option value="editor">Editor (Animais, Plantel, Ninhadas, Galeria, Depoimentos)</option>
                  <option value="admin">Administrador (+ Reservas, Documentos Privados, LGPD, Configurações, Auditoria)</option>
                  <option value="super_admin">Superadministrador (Controle total + Exclusões + Gestão de Usuários)</option>
                </select>
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={inviting}>
                <UserPlus size={14} /> {inviting ? 'Provisionando…' : 'Enviar convite seguro'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <p className="text-muted">Carregando usuários…</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nome / E-mail</th>
                <th>Função RBAC</th>
                <th>MFA</th>
                <th>Último acesso</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.display_name}</strong>
                    <div className="text-muted" style={{ fontSize: '0.8rem' }}>{u.email}</div>
                  </td>
                  <td>
                    <select
                      aria-label={`Função de ${u.display_name}`}
                      value={u.role}
                      disabled={u.id === profile.id}
                      onChange={(e) => void handleRoleUpdate(u, e.target.value as AdminRole, u.is_active)}
                      style={{ background: '#0b0c0e', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 6, padding: '0.3rem 0.5rem' }}
                    >
                      <option value="editor">{LABELS.role.editor}</option>
                      <option value="admin">{LABELS.role.admin}</option>
                      <option value="super_admin">{LABELS.role.super_admin}</option>
                    </select>
                  </td>
                  <td>{u.mfa_enforced ? 'Obrigatório (AAL2)' : 'Opcional'}</td>
                  <td>{formatDateTimePtBr(u.last_login_at)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {u.id !== profile.id && (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-primary'}`}
                          onClick={() => void handleRoleUpdate(u, u.role, !u.is_active)}
                        >
                          {u.is_active ? 'Desativar' : 'Reativar'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleRevoke(u)}
                      >
                        <LogOut size={13} /> Revogar sessões
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
