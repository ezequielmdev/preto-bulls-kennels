import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedTestimonials } from '@/services/publicApi';
import type { Testimonial } from '@/types/domain';

export function TestimonialsPage() {
  const { settings, isBackendConfigured } = useSite();
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(isBackendConfigured);

  useSeo({
    title: 'Depoimentos Reais',
    description: `Depoimentos reais de clientes e tutores autorizados da ${settings.brand_name}.`,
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
        const data = await fetchPublishedTestimonials();
        if (!cancelled) setItems(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [isBackendConfigured]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">Relatos Verificados</span>
            <h1 className="section-title text-metallic">Depoimentos Reais</h1>
            <p className="section-subtitle">
              Exibimos exclusivamente depoimentos reais de clientes que autorizaram formalmente sua publicação.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-muted">Carregando depoimentos…</p>
        ) : items.length > 0 ? (
          <div className="grid-cards">
            {items.map((t) => (
              <blockquote key={t.id} className="card" style={{ margin: 0 }}>
                {t.photo_url && (
                  <div className="animal-card__media" style={{ aspectRatio: '16 / 10' }}>
                    <img src={t.photo_url} alt={`Foto autorizada enviada por ${t.client_name}`} loading="lazy" />
                  </div>
                )}
                <div className="card__body">
                  <p style={{ marginTop: 0, fontStyle: 'italic' }}>“{t.content}”</p>
                  <footer className="text-muted" style={{ fontSize: '0.88rem' }}>
                    <strong style={{ color: '#f8fafc' }}>{t.client_name}</strong>
                    {t.client_city ? ` • ${t.client_city}` : ''}
                    {t.animal_reference && (
                      <div style={{ marginTop: '0.2rem' }}>Exemplar: {t.animal_reference}</div>
                    )}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        marginTop: '0.55rem',
                        fontSize: '0.76rem',
                        color: '#6ee7b7',
                      }}
                    >
                      <ShieldCheck size={14} aria-hidden="true" />
                      Publicação autorizada pelo cliente
                    </div>
                  </footer>
                </div>
              </blockquote>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Nenhum depoimento publicado ainda</h2>
            <p>
              Por respeito à veracidade e à LGPD, não utilizamos depoimentos fictícios. Novos relatos autorizados
              serão publicados pelo administrador.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
