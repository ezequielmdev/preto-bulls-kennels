import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useSeo } from '@/hooks/useSeo';
import { deleteTestimonial, fetchAdminTestimonials, saveTestimonial } from '@/services/adminApi';
import type { Testimonial } from '@/types/domain';
import { testimonialFormSchema } from '@/utils/validation';

export function AdminTestimonialsPage() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);

  const [clientName, setClientName] = useState('');
  const [clientCity, setClientCity] = useState('');
  const [animalRef, setAnimalRef] = useState('');
  const [content, setContent] = useState('');
  const [hasConsent, setHasConsent] = useState(false);
  const [consentNotes, setConsentNotes] = useState('');
  const [isPublished, setIsPublished] = useState(false);

  useSeo({ title: 'Gerenciar Depoimentos Reais', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchAdminTestimonials());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar depoimentos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = testimonialFormSchema.safeParse({
      client_name: clientName,
      client_city: clientCity || undefined,
      animal_reference: animalRef || undefined,
      content,
      has_publication_consent: hasConsent,
      consent_notes: consentNotes || undefined,
      is_published: isPublished,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique os campos obrigatórios.');
      return;
    }

    setSaving(true);
    try {
      await saveTestimonial({
        client_name: parsed.data.client_name,
        client_city: parsed.data.client_city || null,
        animal_reference: parsed.data.animal_reference || null,
        content: parsed.data.content,
        photo_url: null,
        photo_storage_path: null,
        has_publication_consent: parsed.data.has_publication_consent,
        consent_recorded_at: parsed.data.has_publication_consent ? new Date().toISOString() : null,
        consent_notes: parsed.data.consent_notes || null,
        is_published: parsed.data.is_published,
      });
      setClientName('');
      setClientCity('');
      setAnimalRef('');
      setContent('');
      setHasConsent(false);
      setConsentNotes('');
      setIsPublished(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar depoimento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: Testimonial) {
    setError(null);
    const nextPublished = !item.is_published;
    if (nextPublished && !item.has_publication_consent) {
      setError('Não é permitido publicar um depoimento sem autorização expressa do cliente registrada (LGPD).');
      return;
    }
    try {
      const updated = await saveTestimonial(
        {
          client_name: item.client_name,
          client_city: item.client_city,
          animal_reference: item.animal_reference,
          content: item.content,
          photo_url: item.photo_url,
          photo_storage_path: item.photo_storage_path,
          has_publication_consent: item.has_publication_consent,
          consent_recorded_at: item.consent_recorded_at,
          consent_notes: item.consent_notes,
          is_published: nextPublished,
        },
        item.id,
      );
      setItems((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar publicação do depoimento.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    try {
      await deleteTestimonial(deleteTarget);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir depoimento.');
    }
  }

  return (
    <div className="form-stack">
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        Depoimentos Reais de Clientes
      </h1>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card">
        <div className="card__body">
          <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.05rem' }}>
            Cadastrar Depoimento Autorizado
          </h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="dep-name">Nome do cliente *</label>
                <input id="dep-name" type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="dep-city">Cidade / UF (opcional)</label>
                <input id="dep-city" type="text" value={clientCity} onChange={(e) => setClientCity(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="dep-animal">Exemplar / Filhote (opcional)</label>
                <input id="dep-animal" type="text" value={animalRef} onChange={(e) => setAnimalRef(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="dep-consent-note">Registro da autorização (ex: WhatsApp em DD/MM/AAAA)</label>
                <input id="dep-consent-note" type="text" value={consentNotes} onChange={(e) => setConsentNotes(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="dep-content">Texto real do depoimento *</label>
              <textarea id="dep-content" required value={content} onChange={(e) => setContent(e.target.value)} />
            </div>

            <label className="checkbox-row">
              <input type="checkbox" checked={hasConsent} onChange={(e) => setHasConsent(e.target.checked)} />
              <span>Confirmo que o cliente concedeu autorização expressa para publicação deste depoimento (obrigatório pela LGPD e restrição de banco de dados).</span>
            </label>
            <label className="checkbox-row">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              <span>Publicar no site</span>
            </label>

            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar depoimento'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <p className="text-muted">Carregando depoimentos…</p>
      ) : (
        <div className="grid-cards">
          {items.map((t) => (
            <div key={t.id} className="card">
              <div className="card__body form-stack" style={{ gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <strong>{t.client_name}</strong>
                  <span className={`badge ${t.is_published ? 'badge--disponivel' : 'badge--neutral'}`}>
                    {t.is_published ? 'Publicado' : 'Rascunho'}
                  </span>
                </div>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>“{t.content}”</p>
                <div style={{ fontSize: '0.78rem', color: t.has_publication_consent ? '#6ee7b7' : '#fca5a5' }}>
                  Autorização registrada: {t.has_publication_consent ? 'Sim' : 'Não'}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${t.is_published ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => void handleTogglePublish(t)}
                  >
                    {t.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                    {t.is_published ? 'Publicado' : 'Publicar'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(t)}
                  >
                    <Trash2 size={13} /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir depoimento?"
        description={`O depoimento de "${deleteTarget?.client_name}" será excluído permanentemente.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
