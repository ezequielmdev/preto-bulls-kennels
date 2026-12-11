import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchSecurityEvents, resolveSecurityEvent } from '@/services/adminApi';
import { unenrollTotpMfa } from '@/services/authService';
import type { SecurityEvent } from '@/types/domain';
import { formatDateTimePtBr } from '@/utils/format';

export function AdminSecurityPage() {
  const { mfa, refreshAuth, signOut } = useAuth();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'Segurança, Sessões & MFA', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEvents(await fetchSecurityEvents(100));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar eventos de segurança.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRemoveFactor(factorId: string) {
    setError(null);
    try {
      await unenrollTotpMfa(factorId);
      await refreshAuth();
      setFeedback('Fator MFA removido. Configure um novo autenticador imediatamente se MFA for obrigatório.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover fator MFA.');
    }
  }

  async function handleResolve(id: number) {
    await resolveSecurityEvent(id);
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, resolved: true } : e)));
  }

  return (
    <div className="form-stack">
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        Segurança, MFA e Monitoramento
      </h1>

      {feedback && <div className="alert alert--success">{feedback}</div>}
      {error && <div className="alert alert--error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
              <KeyRound size={16} style={{ display: 'inline', marginRight: '0.4rem' }} />
              Autenticação Multifator (MFA / AAL2)
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Nível atual da sessão: <strong>{mfa?.currentLevel?.toUpperCase() ?? 'DESCONHECIDO'}</strong>
            </p>
            {(mfa?.verifiedTotpFactors.length ?? 0) > 0 ? (
              mfa!.verifiedTotpFactors.map((f) => (
                <div key={f.id} className="alert alert--success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span>
                    <strong>{f.friendly_name || 'Autenticador TOTP'}</strong>
                    <span style={{ display: 'block', fontSize: '0.78rem' }}>
                      Ativado em {formatDateTimePtBr(f.created_at)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => void handleRemoveFactor(f.id)}
                  >
                    Remover
                  </button>
                </div>
              ))
            ) : (
              <div className="alert alert--warning">Nenhum fator TOTP verificado encontrado.</div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
              Controle de Sessões
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Em caso de perda de celular ou suspeita de acesso indevido, encerre imediatamente todas as sessões
              administrativas ativas em todos os dispositivos.
            </p>
            <div>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => void signOut('global')}>
                <LogOut size={14} /> Encerrar TODAS as sessões ativas
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__body form-stack">
          <h2 className="font-heading" style={{ margin: 0, fontSize: '1.08rem' }}>
            <ShieldAlert size={17} style={{ display: 'inline', marginRight: '0.4rem' }} />
            Alertas e Eventos de Segurança ({events.length})
          </h2>
          {loading ? (
            <p className="text-muted">Carregando eventos…</p>
          ) : events.length === 0 ? (
            <p className="text-muted">Nenhum evento de segurança registrado.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Evento</th>
                    <th>Severidade</th>
                    <th>Origem</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td>{formatDateTimePtBr(ev.created_at)}</td>
                      <td><code>{ev.event_type}</code></td>
                      <td>{ev.severity}</td>
                      <td>{ev.source}</td>
                      <td>
                        {ev.resolved ? (
                          <span style={{ color: '#6ee7b7', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <CheckCircle2 size={14} /> Resolvido
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void handleResolve(ev.id)}
                          >
                            Marcar resolvido
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
