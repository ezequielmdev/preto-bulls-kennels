import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useSeo } from '@/hooks/useSeo';
import {
  deleteLitter,
  deletePublicMediaPaths,
  fetchAdminAnimals,
  fetchAdminLitters,
  saveLitter,
  uploadPublicMediaFile,
} from '@/services/adminApi';
import type { Animal, Litter, LitterStatus } from '@/types/domain';
import { formatDatePtBr, LABELS } from '@/utils/format';
import { slugify } from '@/utils/security';
import { litterFormSchema } from '@/utils/validation';

export function AdminLittersPage() {
  const [litters, setLitters] = useState<Litter[]>([]);
  const [adults, setAdults] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Litter | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [sireName, setSireName] = useState('');
  const [damName, setDamName] = useState('');
  const [sireAnimalId, setSireAnimalId] = useState('');
  const [damAnimalId, setDamAnimalId] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<LitterStatus>('em_andamento');
  const [isPublished, setIsPublished] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useSeo({ title: 'Gerenciar Ninhadas', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [litterRows, allAnimals] = await Promise.all([fetchAdminLitters(), fetchAdminAnimals()]);
      setLitters(litterRows);
      setAdults(allAnimals.filter((a) => a.category === 'adulto'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar ninhadas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setBirthDate('');
    setSireName('');
    setDamName('');
    setSireAnimalId('');
    setDamAnimalId('');
    setDescription('');
    setStatus('em_andamento');
    setIsPublished(false);
    setIsFeatured(false);
    setCoverUrl(null);
    setCoverPath(null);
  }

  function startEdit(l: Litter) {
    setEditingId(l.id);
    setName(l.name);
    setSlug(l.slug);
    setBirthDate(l.birth_date ?? '');
    setSireName(l.sire_name ?? '');
    setDamName(l.dam_name ?? '');
    setSireAnimalId(l.sire_animal_id ?? '');
    setDamAnimalId(l.dam_animal_id ?? '');
    setDescription(l.description ?? '');
    setStatus(l.status);
    setIsPublished(l.is_published);
    setIsFeatured(l.is_featured);
    setCoverUrl(l.cover_image_url);
    setCoverPath(l.cover_storage_path);
  }

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const oldPath = coverPath;
      const uploaded = await uploadPublicMediaFile(file, 'litters', false);
      setCoverUrl(uploaded.publicUrl);
      setCoverPath(uploaded.storagePath);
      if (oldPath) await deletePublicMediaPaths([oldPath]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar capa da ninhada.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = litterFormSchema.safeParse({
      name,
      slug,
      birth_date: birthDate || undefined,
      sire_name: sireName || undefined,
      dam_name: damName || undefined,
      sire_animal_id: sireAnimalId || null,
      dam_animal_id: damAnimalId || null,
      description: description || undefined,
      status,
      is_published: isPublished,
      is_featured: isFeatured,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique os campos da ninhada.');
      return;
    }

    setSaving(true);
    try {
      await saveLitter(
        {
          name: parsed.data.name,
          slug: parsed.data.slug,
          birth_date: parsed.data.birth_date || null,
          sire_name: parsed.data.sire_name || null,
          dam_name: parsed.data.dam_name || null,
          sire_animal_id: parsed.data.sire_animal_id ?? null,
          dam_animal_id: parsed.data.dam_animal_id ?? null,
          description: parsed.data.description || null,
          cover_image_url: coverUrl,
          cover_storage_path: coverPath,
          status: parsed.data.status,
          is_published: parsed.data.is_published,
          is_featured: parsed.data.is_featured,
        },
        editingId ?? undefined,
      );
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar ninhada.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteLitter(deleteTarget);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir ninhada.');
    }
  }

  return (
    <div className="form-stack">
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        Sistema de Ninhadas
      </h1>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card">
        <div className="card__body">
          <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.08rem' }}>
            {editingId ? 'Editar Ninhada' : 'Cadastrar Nova Ninhada'}
          </h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="lit-name">Nome da ninhada *</label>
                <input
                  id="lit-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) setSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="lit-slug">URL amigável (slug) *</label>
                <input
                  id="lit-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="lit-birth">Data de nascimento</label>
                <input id="lit-birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="lit-status">Status *</label>
                <select id="lit-status" value={status} onChange={(e) => setStatus(e.target.value as LitterStatus)}>
                  <option value="planejada">Planejada</option>
                  <option value="em_andamento">Em acompanhamento</option>
                  <option value="disponivel">Filhotes disponíveis</option>
                  <option value="encerrada">Encerrada</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="lit-sire">Padreador (Pai — texto)</label>
                <input id="lit-sire" type="text" value={sireName} onChange={(e) => setSireName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="lit-dam">Matriz (Mãe — texto)</label>
                <input id="lit-dam" type="text" value={damName} onChange={(e) => setDamName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="lit-sire-id">Vincular Pai cadastrado (opcional)</label>
                <select
                  id="lit-sire-id"
                  value={sireAnimalId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSireAnimalId(nextId);
                    const found = adults.find((a) => a.id === nextId);
                    if (found && !sireName) setSireName(found.name);
                  }}
                >
                  <option value="">Nenhum</option>
                  {adults
                    .filter((a) => a.sex === 'macho')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="lit-dam-id">Vincular Mãe cadastrada (opcional)</label>
                <select
                  id="lit-dam-id"
                  value={damAnimalId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setDamAnimalId(nextId);
                    const found = adults.find((a) => a.id === nextId);
                    if (found && !damName) setDamName(found.name);
                  }}
                >
                  <option value="">Nenhuma</option>
                  {adults
                    .filter((a) => a.sex === 'femea')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="lit-desc">Descrição</label>
              <textarea id="lit-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Enviar fotografia de capa
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleCoverUpload(e)}
                  style={{ display: 'none' }}
                />
              </label>
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt="Capa da ninhada"
                  style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 6 }}
                />
              )}
            </div>

            <div className="form-grid">
              <label className="checkbox-row">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                <span>Publicar ninhada no site</span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                <span>Destacar na página inicial</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Cadastrar ninhada'}
              </button>
              {editingId && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <p className="text-muted">Carregando ninhadas…</p>
      ) : (
        <div className="grid-cards">
          {litters.map((l) => (
            <div key={l.id} className="card">
              <div className="card__body form-stack" style={{ gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge--blue">{LABELS.litterStatus[l.status]}</span>
                  <span className="badge badge--neutral">{l.is_published ? 'Publicada' : 'Rascunho'}</span>
                </div>
                <h3 className="font-heading" style={{ margin: 0 }}>{l.name}</h3>
                {(l.sire_name || l.dam_name || l.sire_animal_id || l.dam_animal_id) && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--accent-gold-soft)' }}>
                    Cruzamento:{' '}
                    <strong>
                      {adults.find((a) => a.id === l.sire_animal_id)?.name || l.sire_name || 'Pai a definir'}
                    </strong>{' '}
                    ×{' '}
                    <strong>
                      {adults.find((a) => a.id === l.dam_animal_id)?.name || l.dam_name || 'Mãe a definir'}
                    </strong>
                  </div>
                )}
                <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                  Nascimento: {formatDatePtBr(l.birth_date)} • Filhotes cadastrados: {l.puppies?.length ?? 0}
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  <Link to={`/admin/animais/novo?litterId=${l.id}`} className="btn btn-primary btn-sm">
                    <Plus size={13} /> Cadastrar filhote
                  </Link>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(l)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(l)}
                    aria-label={`Excluir ninhada ${l.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir ninhada?"
        description={`A ninhada "${deleteTarget?.name}" será removida. Os filhotes cadastrados individualmente permanecerão no banco sem vínculo de ninhada.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
