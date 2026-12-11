import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedGallery } from '@/services/publicApi';
import type { GalleryCategory, GalleryItem } from '@/types/domain';
import { LABELS } from '@/utils/format';

const CATEGORIES: Array<{ value: 'todas' | GalleryCategory; label: string }> = [
  { value: 'todas', label: 'Todas' },
  { value: 'filhotes', label: 'Filhotes' },
  { value: 'adultos', label: 'Adultos' },
  { value: 'matrizes', label: 'Matrizes' },
  { value: 'padreadores', label: 'Padreadores' },
  { value: 'ninhadas', label: 'Ninhadas' },
  { value: 'estrutura', label: 'Estrutura do Canil' },
  { value: 'eventos', label: 'Eventos' },
];

export function GalleryPage() {
  const { settings, isBackendConfigured } = useSite();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [category, setCategory] = useState<'todas' | GalleryCategory>('todas');
  const [loading, setLoading] = useState(isBackendConfigured);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  useSeo({
    title: 'Galeria de Fotografias',
    description: `Galeria oficial de filhotes, adultos, matrizes, padreadores, ninhadas, estrutura e eventos da ${settings.brand_name}.`,
  });

  useEffect(() => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchPublishedGallery(category === 'todas' ? undefined : category);
        if (!cancelled) setItems(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [category, isBackendConfigured]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">Registros Oficiais</span>
            <h1 className="section-title text-metallic">Galeria de Fotografias</h1>
            <p className="section-subtitle">
              Fotografias oficiais do plantel, estrutura do canil e eventos da {settings.brand_name}.
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="filter-pills" role="group" aria-label="Categorias da galeria">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                className={`filter-pill ${category === c.value ? 'active' : ''}`}
                onClick={() => setCategory(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-muted">Carregando fotografias…</p>
        ) : items.length > 0 ? (
          <div className="grid-cards">
            {items.map((item) => (
              <figure key={item.id} className="card" style={{ margin: 0 }}>
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  aria-label={`Ampliar fotografia ${item.title}`}
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: 0,
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <div className="animal-card__media">
                    <img src={item.public_url} alt={item.alt_text} loading="lazy" />
                  </div>
                </button>
                <figcaption className="card__body">
                  <span className="badge badge--neutral">{LABELS.galleryCategory[item.category]}</span>
                  <h2 className="font-heading" style={{ margin: '0.55rem 0 0.25rem', fontSize: '1rem' }}>
                    {item.title}
                  </h2>
                  {item.caption && (
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                      {item.caption}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Nenhuma fotografia publicada nesta categoria</h2>
            <p>As imagens enviadas pelo administrador no painel CMS aparecem automaticamente aqui.</p>
          </div>
        )}
      </div>

      {lightboxItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="modal-panel"
            style={{ maxWidth: '880px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h2 className="font-heading" style={{ margin: 0, fontSize: '1.08rem' }}>
                {lightboxItem.title}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Fechar visualização ampliada"
                onClick={() => setLightboxItem(null)}
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={lightboxItem.public_url}
              alt={lightboxItem.alt_text}
              style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: '8px' }}
            />
            {lightboxItem.caption && (
              <p className="text-muted" style={{ marginBottom: 0, marginTop: '0.85rem' }}>
                {lightboxItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
