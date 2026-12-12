import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ShieldCheck, Trash2 } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import {
  anonymizeContactMessage,
  fetchContactMessages,
  fetchLgpdRequests,
  purgeExpiredContacts,
  updateContactMessageStatus,
  updateLgpdRequest,
} from '@/services/adminApi';
import type { ContactMessage, LgpdRequest, LgpdRequestStatus } from '@/types/domain';
import { formatDateTimePtBr, LABELS } from '@/utils/format';

export function AdminLgpdContactsPage() {
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [requests, setRequests] = useState<LgpdRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'LGPD & Mensagens de Contato', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, r] = await Promise.all([fetchContactMessages(), fetchLgpdRequests()]);
      setContacts(c);
      setRequests(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados de privacidade.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAnonymize(id: string) {
    try {
      await anonymizeContactMessage(id);
      setFeedback('Mensagem anonimizada com registro em auditoria.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao anonimizar.');
    }
  }

  async function handlePurgeExpired() {
    try {
      const count = await purgeExpiredContacts();
      setFeedback(`Rotina de retenção LGPD executada: ${count} registro(s) expirado(s) anonimizado(s).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar expurgo.');
    }
  }

  async function handleUpdateRequest(req: LgpdRequest, nextStatus: LgpdRequestStatus, verified: boolean, responseText: string) {
    try {
      await updateLgpdRequest(req.id, {
        status: nextStatus,
        identity_verified: verified,
        admin_response: responseText,
      });
      setFeedback(`Protocolo ${req.protocol_code} atualizado.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar solicitação LGPD.');
    }
  }

  return (
    <div className="form-stack">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
          Privacidade (LGPD) &amp; Mensagens de Contato
        </h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handlePurgeExpired()}>
          <Trash2 size={14} /> Executar rotina de retenção (expirados)
        </button>
      </div>

      {feedback && <div className="alert alert--success">{feedback}</div>}
      {error && <div className="alert alert--error">{error}</div>}
      <div
        className="alert alert--info"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}
      >
        <span>
          As fichas completas de reserva e os documentos privados (RG/CPF/CNH e Comprovante de Residência) possuem
          anonimização e exclusão LGPD dedicadas no <strong>Painel de Reservas</strong>.
        </span>
        <Link to="/admin/reservas" className="btn btn-secondary btn-sm">
          <CalendarCheck size={14} aria-hidden="true" /> Abrir Reservas
        </Link>
      </div>
      {loading && <p className="text-muted">Carregando registros…</p>}

      {/* Solicitações de Titulares LGPD */}
      <div className="card">
        <div className="card__body form-stack">
          <h2 className="font-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
            <ShieldCheck size={17} style={{ display: 'inline', marginRight: '0.4rem' }} />
            Solicitações de Direitos dos Titulares ({requests.length})
          </h2>
          {requests.length === 0 ? (
            <p className="text-muted">Nenhuma solicitação LGPD recebida.</p>
          ) : (
            requests.map((req) => (
              <div key={req.id} className="alert form-stack" style={{ gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong>{req.protocol_code} — {req.requester_name} ({req.requester_email})</strong>
                  <span className="badge badge--blue">{LABELS.lgpdStatus[req.status]}</span>
                </div>
                <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                  Direito: <strong>{LABELS.lgpdRequestType[req.request_type]}</strong> • Recebida em {formatDateTimePtBr(req.created_at)}
                </div>
                <p style={{ margin: 0 }}>{req.details}</p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {(['em_analise', 'atendida', 'recusada'] as LgpdRequestStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        void handleUpdateRequest(
                          req,
                          st,
                          true,
                          req.admin_response || `Solicitação marcada como ${LABELS.lgpdStatus[st]}.`,
                        )
                      }
                    >
                      Marcar: {LABELS.lgpdStatus[st]}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Mensagens do Formulário de Contato */}
      <div className="card">
        <div className="card__body form-stack">
          <h2 className="font-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
            Mensagens de Contato ({contacts.length})
          </h2>
          {contacts.length === 0 ? (
            <p className="text-muted">Nenhuma mensagem de contato registrada.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Remetente</th>
                    <th>Canal</th>
                    <th>Mensagem</th>
                    <th>Status / LGPD</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((m) => (
                    <tr key={m.id}>
                      <td>{formatDateTimePtBr(m.created_at)}</td>
                      <td>{m.sender_name}</td>
                      <td>{m.contact_channel}</td>
                      <td>
                        <strong>{m.subject}</strong>
                        <div className="text-muted" style={{ fontSize: '0.84rem' }}>{m.message}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <select
                            aria-label={`Status da mensagem de ${m.sender_name}`}
                            value={m.status}
                            disabled={m.status === 'anonimizado'}
                            onChange={(e) => {
                              setError(null);
                              void updateContactMessageStatus(
                                m.id,
                                e.target.value as ContactMessage['status'],
                              )
                                .then(load)
                                .catch((err) =>
                                  setError(err instanceof Error ? err.message : 'Erro ao atualizar status.'),
                                );
                            }}
                            style={{ background: '#0b0c0e', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 6, padding: '0.3rem 0.45rem' }}
                          >
                            <option value="novo">Novo</option>
                            <option value="em_atendimento">Em atendimento</option>
                            <option value="arquivado">Arquivado</option>
                            <option value="anonimizado">Anonimizado</option>
                          </select>
                          {m.status !== 'anonimizado' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => void handleAnonymize(m.id)}
                            >
                              Anonimizar
                            </button>
                          )}
                        </div>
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
