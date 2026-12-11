import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MessageCircle } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedLitters } from '@/services/publicApi';
import type { Litter } from '@/types/domain';
import { formatDatePtBr, LABELS } from '@/utils/format';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function LittersPage() {
  const { settings, isBackendConfigured } = useSite();
  const [litters, setLitters] = useState<Litter[]>([]);
  const [loading, setLoading] = useState(isBackendConfigured);

  useSeo({
    title: 'Ninhadas',
    description: `Acompanhe as ninhadas e filhotes individuais da ${settings.brand_name} em ${settings.location_label}.`,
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
        const data = await fetchPublishedLitters();
        if (!cancelled) setLitters(data);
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
            <span className="eyebrow">Histórico &amp; Disponibilidade</span>
            <h1 className="section-title text-metallic">Ninhadas</h1>
            <p className="section-subtitle">
              Cada ninhada conta com acompanhamento dedicado e cadastro individual de cada filhote.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-muted">Carregando ninhadas…</p>
        ) : litters.length > 0 ? (
          <div className="grid-cards">
            {litters.map((litter) => (
              <article key={litter.id} className="card">
                {litter.cover_image_url && (
                  <div className="animal-card__media">
                    <img src={litter.cover_image_url} alt={`Ninhada ${litter.name}`} loading="lazy" />
                  </div>
                )}
                <div className="card__body">
                  <span className="badge badge--blue">{LABELS.litterStatus[litter.status]}</span>
                  <h2 className="font-heading" style={{ margin: '0.65rem 0 0.4rem', fontSize: '1.2rem' }}>
                    <Link to={`/ninhadas/${litter.slug}`}>{litter.name}</Link>
                  </h2>

                  {litter.birth_date && (
                    <p
                      className="text-muted"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.86rem', margin: '0 0 0.5rem' }}
                    >
                      <Calendar size={14} aria-hidden="true" />
                      Nascimento: {formatDatePtBr(litter.birth_date)}
                    </p>
                  )}

                  {(litter.sire_name || litter.dam_name) && (
                    <p className="text-muted" style={{ fontSize: '0.88rem', margin: '0 0 0.75rem' }}>
                      {litter.sire_name && <><strong>Pai:</strong> {litter.sire_name}<br /></>}
                      {litter.dam_name && <><strong>Mãe:</strong> {litter.dam_name}</>}
                    </p>
                  )}

                  {litter.description && (
                    <p className="text-muted" style={{ fontSize: '0.9rem', margin: '0 0 1rem' }}>
                      {litter.description}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <Link to={`/ninhadas/${litter.slug}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                      Ver ninhada ({litter.puppies?.length ?? 0} filhotes)
                    </Link>
                    <a
                      href={buildWhatsAppUrl(WHATSAPP_MESSAGES.litter(litter.name), settings.whatsapp_number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-whatsapp btn-sm"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Nenhuma ninhada publicada no momento</h2>
            <p>Entre em contato pelo WhatsApp para informações sobre reservas e planejamento de ninhadas.</p>
          </div>
        )}
      </div>
    </section>
  );
}
