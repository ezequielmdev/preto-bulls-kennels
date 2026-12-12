import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useSeo } from '@/hooks/useSeo';
import {
  createGalleryItem,
  deleteGalleryItem,
  fetchAdminGallery,
  toggleGalleryItemPublish,
} from '@/services/adminApi';
import type { GalleryCategory, GalleryItem } from '@/types/domain';
import { LABELS } from '@/utils/format';

export function AdminGalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [category, setCategory] = useState<GalleryCategory>('filhotes');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [altText, setAltText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isPublished, setIsPublished] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  useSeo({ title: 'Gerenciar Galeria', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminGallery();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar galeria.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file || title.trim().length < 2) {
      setError('Selecione uma imagem válida e informe um título.');
      return;
    }

    setUploading(true);
    try {
      await createGalleryItem({
        file,
        category,
        title: title.trim(),
        caption: caption.trim() || undefined,
        altText: altText.trim() || title.trim(),
        isPublished,
      });
      setTitle('');
      setCaption('');
      setAltText('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar fotografia.');
    } finally {
      setUploading(false);
    }
  }

  async function handleToggle(item: GalleryItem) {
    setError(null);
    try {
      await toggleGalleryItemPublish(item.id, !item.is_published);
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_published: !i.is_published } : i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar publicação da imagem.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    try {
      await deleteGalleryItem(deleteTarget);
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir imagem da galeria.');
    }
  }

  return (
    <div className="form-stack">
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        Galeria de Fotografias
      </h1>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card">
        <div className="card__body">
          <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.05rem' }}>
            Adicionar Fotografia Oficial
          </h2>
          <form onSubmit={handleUpload} className="form-stack">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="gal-cat">Categoria *</label>
                <select
                  id="gal-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GalleryCategory)}
                >
                  {(Object.keys(LABELS.galleryCategory) as GalleryCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {LABELS.galleryCategory[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="gal-title">Título *</label>
                <input id="gal-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="gal-alt">Texto alternativo (acessibilidade)</label>
                <input
                  id="gal-alt"
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Descreva a fotografia para leitores de tela"
                />
              </div>
              <div className="field">
                <label htmlFor="gal-file">Imagem (JPG, PNG ou WebP) *</label>
                <input
                  ref={fileInputRef}
                  id="gal-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="gal-caption">Legenda (opcional)</label>
              <input id="gal-caption" type="text" value={caption} onChange={(e) => setCaption(e.target.value)} />
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              <span>Publicar imediatamente na galeria pública</span>
            </label>
            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
                <Upload size={14} /> {uploading ? 'Enviando e otimizando…' : 'Enviar fotografia'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <p className="text-muted">Carregando fotografias…</p>
      ) : (
        <div className="grid-cards">
          {items.map((item) => (
            <div key={item.id} className="card">
              <div className="animal-card__media">
                <img src={item.public_url} alt={item.alt_text} loading="lazy" />
              </div>
              <div className="card__body">
                <span className="badge badge--neutral">{LABELS.galleryCategory[item.category]}</span>
                <h3 className="font-heading" style={{ margin: '0.5rem 0 0.25rem', fontSize: '0.98rem' }}>
                  {item.title}
                </h3>
                <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${item.is_published ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => void handleToggle(item)}
                  >
                    {item.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                    {item.is_published ? 'Publicada' : 'Oculta'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Excluir ${item.title}`}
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
        title="Excluir fotografia da galeria?"
        description="A imagem será removida do site e excluída permanentemente do Supabase Storage."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
