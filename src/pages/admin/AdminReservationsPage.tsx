import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, MessageCircle, Save, Shield, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import {
  anonymizeReservation,
  deleteReservation,
  fetchAdminReservations,
  updateReservation,
} from '@/services/adminApi';
import type { PuppyReservation, ReservationStatus } from '@/types/domain';
import { formatDateTimePtBr, LABELS } from '@/utils/format';
import { buildWhatsAppUrl } from '@/utils/security';

const STATUS_FILTERS: Array<'todas' | ReservationStatus> = [
  'todas',
  'nova',
  'em_contato',
  'aguardando_sinal',
  'confirmada',
  'concluida',
  'cancelada',
];

export function AdminReservationsPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState<PuppyReservation[]>([]);
  const [filterStatus, setFilterStatus] = useState<'todas' | ReservationStatus>('todas');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PuppyReservation | null>(null);

  useSeo({ title: 'Painel de Reservas de Filhotes', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminReservations();
      setItems(data);
      const drafts: Record<string, string> = {};
      for (const r of data) {
        drafts[r.id] = r.admin_notes ?? '';
      }
      setNotesDraft(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar reservas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleStatusChange(item: PuppyReservation, status: ReservationStatus) {
    setError(null);
    setFeedback(null);
    try {
      await updateReservation(item.id, {
        status,
        admin_notes: notesDraft[item.id] ?? item.admin_notes ?? null,
      });
      setItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, status } : r)));
      setFeedback(`Status da reserva ${item.protocol_code} atualizado para "${LABELS.reservationStatus[status]}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status.');
    }
  }

  async function handleSaveNotes(item: PuppyReservation) {
    setError(null);
    setFeedback(null);
    try {
      await updateReservation(item.id, {
        status: item.status,
        admin_notes: notesDraft[item.id] ?? '',
      });
      setFeedback(`Anotações da reserva ${item.protocol_code} salvas.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar anotações.');
    }
  }

  async function handleAnonymize(item: PuppyReservation) {
    setError(null);
    try {
      await anonymizeReservation(item.id);
      setFeedback(`Dados pessoais da reserva ${item.protocol_code} anonimizados conforme LGPD.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao anonimizar reserva.');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteReservation(deleteTarget.id);
      setDeleteTarget(null);
      setFeedback('Reserva removida.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir reserva.');
    }
  }

  const visible = items.filter((r) => filterStatus === 'todas' || r.status === filterStatus);

  return (
    <div className="form-stack">
      <div>
        <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CalendarCheck size={22} style={{ color: '#00c2ff' }} aria-hidden="true" />
          Painel de Reservas de Filhotes
        </h1>
        <p className="text-muted" style={{ margin: '0.25rem 0 0' }}>
          Todas as solicitações enviadas pela página pública <code>/reserva</code> aparecem automaticamente aqui.
        </p>
      </div>

      <div className="filter-pills">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            className={`filter-pill ${filterStatus === st ? 'active' : ''}`}
            onClick={() => setFilterStatus(st)}
          >
            {st === 'todas' ? `Todas (${items.length})` : LABELS.reservationStatus[st]}
          </button>
        ))}
      </div>

      {feedback && <div className="alert alert--success">{feedback}</div>}
      {error && <div className="alert alert--error">{error}</div>}

      {loading ? (
        <p className="text-muted">Carregando solicitações de reserva…</p>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <h2>Nenhuma reserva neste filtro</h2>
          <p>Quando um interessado preencher o formulário em /reserva, a solicitação aparecerá aqui com protocolo.</p>
        </div>
      ) : (
        <div className="form-stack">
          {visible.map((res) => {
            const digits = res.customer_whatsapp.replace(/\D/g, '');
            const waTarget = digits.length >= 10 ? (digits.startsWith('55') ? digits : `55${digits}`) : '';
            const replyText = `Olá ${res.customer_name}! Aqui é da PRETO BULLS KENNELS sobre a sua pré-reserva ${res.protocol_code}.`;

            return (
              <div key={res.id} className="card">
                <div className="card__body form-stack" style={{ gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    <div>
                      <strong style={{ color: '#67e8ff', fontSize: '0.96rem' }}>{res.protocol_code}</strong>
                      <span className="text-muted" style={{ marginLeft: '0.65rem', fontSize: '0.8rem' }}>
                        {formatDateTimePtBr(res.created_at)}
                      </span>
                    </div>
                    <select
                      aria-label={`Status da reserva ${res.protocol_code}`}
                      value={res.status}
                      onChange={(e) => void handleStatusChange(res, e.target.value as ReservationStatus)}
                      style={{
                        background: '#060a10',
                        border: '1px solid rgba(0, 194, 255, 0.4)',
                        borderRadius: 6,
                        padding: '0.4rem 0.65rem',
                        fontWeight: 700,
                      }}
                    >
                      {(Object.keys(LABELS.reservationStatus) as ReservationStatus[]).map((k) => (
                        <option key={k} value={k}>
                          {LABELS.reservationStatus[k]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid" style={{ gap: '0.5rem', fontSize: '0.9rem' }}>
                    <div>
                      <strong>Cliente:</strong> {res.customer_name}
                    </div>
                    <div>
                      <strong>WhatsApp:</strong> {res.customer_whatsapp}
                    </div>
                    <div>
                      <strong>Cidade / UF:</strong> {res.customer_city}
                    </div>
                    {res.customer_email && (
                      <div>
                        <strong>E-mail:</strong> {res.customer_email}
                      </div>
                    )}
                    <div>
                      <strong>Interesse:</strong> {LABELS.reservationInterest[res.interest_type]}
                      {res.animal_name ? ` — Filhote: ${res.animal_name}` : ''}
                      {res.litter_name ? ` — Ninhada: ${res.litter_name}` : ''}
                    </div>
                    <div>
                      <strong>Preferência:</strong> {LABELS.preferredSex[res.preferred_sex]}
                      {res.preferred_color ? ` • Cor: ${res.preferred_color}` : ''}
                    </div>
                  </div>

                  {res.notes && (
                    <div className="alert" style={{ margin: 0, padding: '0.7rem 0.9rem' }}>
                      <strong style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.2rem' }}>
                        Observações do interessado:
                      </strong>
                      <span>{res.notes}</span>
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor={`notes-${res.id}`}>Anotações internas do canil (fila, sinal, entrega)</label>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <input
                        id={`notes-${res.id}`}
                        type="text"
                        value={notesDraft[res.id] ?? ''}
                        onChange={(e) => setNotesDraft((prev) => ({ ...prev, [res.id]: e.target.value }))}
                        placeholder="Ex: Posição #2 na fila, contato feito via WhatsApp…"
                        style={{ flex: 1, minWidth: '220px' }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleSaveNotes(res)}
                      >
                        <Save size={13} /> Salvar nota
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {waTarget && !res.customer_whatsapp.includes('ANONIMIZADO') && (
                      <a
                        href={buildWhatsAppUrl(replyText, waTarget)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp btn-sm"
                      >
                        <MessageCircle size={14} /> Responder no WhatsApp
                      </a>
                    )}
                    {!res.customer_name.includes('ANONIMIZADO') && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleAnonymize(res)}
                      >
                        <Shield size={13} /> Anonimizar (LGPD)
                      </button>
                    )}
                    {profile?.role === 'super_admin' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(res)}
                      >
                        <Trash2 size={13} /> Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir registro de reserva?"
        description={`A solicitação ${deleteTarget?.protocol_code} será removida permanentemente do banco de dados.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
