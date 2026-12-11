import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, ExternalLink, FileText, Lock, MessageCircle, Save, Shield, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import {
  anonymizeReservation,
  createPrivateDocumentSignedUrl,
  deleteReservation,
  fetchAdminReservations,
  updateReservation,
} from '@/services/adminApi';
import type { PuppyReservation, ReservationStatus } from '@/types/domain';
import { formatDatePtBr, formatDateTimePtBr, LABELS } from '@/utils/format';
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
  const [openingDoc, setOpeningDoc] = useState<string | null>(null);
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

  async function handleOpenPrivateDocument(storagePath: string, key: string) {
    setError(null);
    setOpeningDoc(key);
    try {
      const signedUrl = await createPrivateDocumentSignedUrl(storagePath);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível abrir o documento privado.');
    } finally {
      setOpeningDoc(null);
    }
  }

  async function handleAnonymize(item: PuppyReservation) {
    setError(null);
    try {
      await anonymizeReservation(item);
      setFeedback(
        `Dados pessoais e documentos privados da reserva ${item.protocol_code} anonimizados e removidos conforme LGPD.`,
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao anonimizar reserva.');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteReservation(deleteTarget);
      setDeleteTarget(null);
      setFeedback('Reserva e documentos associados removidos permanentemente.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir reserva.');
    }
  }

  const visible = items.filter((r) => filterStatus === 'todas' || r.status === filterStatus);

  return (
    <div className="form-stack">
      <div>
        <h1
          className="font-heading"
          style={{ margin: 0, fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <CalendarCheck size={22} className="accent-icon" aria-hidden="true" />
          Painel de Reservas de Filhotes
        </h1>
        <p className="text-muted" style={{ margin: '0.25rem 0 0' }}>
          Todas as fichas completas e documentos privados enviados em <code>/reserva</code> aparecem aqui.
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
        <p className="text-muted">Carregando fichas de reserva…</p>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <h2>Nenhuma reserva neste filtro</h2>
          <p>Quando um interessado preencher a ficha em /reserva, o dossiê completo aparecerá aqui com protocolo.</p>
        </div>
      ) : (
        <div className="form-stack">
          {visible.map((res) => {
            const digits = res.customer_whatsapp.replace(/\D/g, '');
            const waTarget = digits.length >= 10 ? (digits.startsWith('55') ? digits : `55${digits}`) : '';
            const replyText = `Olá ${res.customer_name}! Aqui é da PRETO BULLS KENNELS sobre a sua reserva ${res.protocol_code} (${res.animal_name || 'Filhote Pit Monster'}).`;

            return (
              <div key={res.id} className="card">
                <div className="card__body form-stack" style={{ gap: '0.85rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--accent-gold-bright)', fontSize: '1rem' }}>
                        {res.protocol_code}
                      </strong>
                      <span className="text-muted" style={{ marginLeft: '0.65rem', fontSize: '0.8rem' }}>
                        {formatDateTimePtBr(res.created_at)}
                      </span>
                    </div>
                    <select
                      aria-label={`Status da reserva ${res.protocol_code}`}
                      value={res.status}
                      onChange={(e) => void handleStatusChange(res, e.target.value as ReservationStatus)}
                      style={{
                        background: '#0b0c0e',
                        border: '1px solid rgba(245, 184, 50, 0.45)',
                        borderRadius: 6,
                        padding: '0.42rem 0.7rem',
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

                  {/* Dossiê estruturado em 4 blocos */}
                  <div className="dossier-grid">
                    <div className="dossier-box">
                      <h3>Dados do Proprietário</h3>
                      <div><strong>Nome:</strong> {res.customer_name}</div>
                      {res.customer_email && <div><strong>E-mail:</strong> {res.customer_email}</div>}
                      {res.customer_cpf && <div><strong>CPF:</strong> {res.customer_cpf}</div>}
                      {res.customer_rg && <div><strong>RG:</strong> {res.customer_rg}</div>}
                      {res.customer_birth_date && (
                        <div><strong>Nascimento:</strong> {formatDatePtBr(res.customer_birth_date)}</div>
                      )}
                      <div><strong>Celular / WhatsApp:</strong> {res.customer_whatsapp}</div>
                      {res.customer_landline && <div><strong>Tel. Residencial:</strong> {res.customer_landline}</div>}
                    </div>

                    <div className="dossier-box">
                      <h3>Endereço de Entrega / Contrato</h3>
                      {res.address_street && <div><strong>Endereço:</strong> {res.address_street}</div>}
                      {res.address_neighborhood && <div><strong>Bairro:</strong> {res.address_neighborhood}</div>}
                      {res.address_complement && <div><strong>Complemento:</strong> {res.address_complement}</div>}
                      <div>
                        <strong>Cidade / Estado:</strong> {res.customer_city}
                        {res.address_state ? ` (${res.address_state})` : ''}
                      </div>
                      {res.address_zip && <div><strong>CEP:</strong> {res.address_zip}</div>}
                    </div>

                    <div className="dossier-box">
                      <h3>Dados do Filhote</h3>
                      <div><strong>Quantidade:</strong> {res.puppy_quantity ?? 1}</div>
                      <div>
                        <strong>Filhote / Referência:</strong> {res.animal_name || LABELS.reservationInterest[res.interest_type]}
                        {res.litter_name ? ` — Ninhada: ${res.litter_name}` : ''}
                      </div>
                      {res.puppy_breed && <div><strong>Raça:</strong> {res.puppy_breed}</div>}
                      <div>
                        <strong>Sexo:</strong> {LABELS.preferredSex[res.preferred_sex]}
                        {res.preferred_color ? ` • Cor: ${res.preferred_color}` : ''}
                      </div>
                      {res.delivery_method && <div><strong>Entrega:</strong> {res.delivery_method}</div>}
                    </div>

                    <div className="dossier-box">
                      <h3>Pagamento &amp; Documentos Privados</h3>
                      {res.payment_method && <div><strong>Forma de pagamento:</strong> {res.payment_method}</div>}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.35rem' }}>
                        {res.id_document_storage_path ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={openingDoc === `${res.id}-id`}
                            onClick={() =>
                              void handleOpenPrivateDocument(res.id_document_storage_path!, `${res.id}-id`)
                            }
                          >
                            <Lock size={13} aria-hidden="true" />
                            {openingDoc === `${res.id}-id` ? 'Gerando link seguro…' : 'Abrir RG / CPF / CNH'}
                            <ExternalLink size={12} aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                            RG/CPF/CNH não anexado ou já removido.
                          </span>
                        )}

                        {res.residence_proof_storage_path ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={openingDoc === `${res.id}-res`}
                            onClick={() =>
                              void handleOpenPrivateDocument(res.residence_proof_storage_path!, `${res.id}-res`)
                            }
                          >
                            <FileText size={13} aria-hidden="true" />
                            {openingDoc === `${res.id}-res`
                              ? 'Gerando link seguro…'
                              : 'Abrir Comprovante de Residência'}
                            <ExternalLink size={12} aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                            Comprovante de residência não anexado ou já removido.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {res.notes && (
                    <div className="alert" style={{ margin: 0, padding: '0.75rem 0.95rem' }}>
                      <strong style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.2rem' }}>
                        Informações adicionais do cliente:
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
                        placeholder="Ex: Documentos conferidos, sinal PIX confirmado, entrega agendada…"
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
                        <Shield size={13} /> Anonimizar e Apagar Docs (LGPD)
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
        title="Excluir ficha de reserva e documentos?"
        description={`A reserva ${deleteTarget?.protocol_code} e os documentos privados anexados serão removidos permanentemente.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
