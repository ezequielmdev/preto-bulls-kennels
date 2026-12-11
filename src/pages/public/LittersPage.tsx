import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CalendarCheck, MessageCircle } from 'lucide-react';
import { ParentagePair } from '@/components/common/ParentagePair';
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
    title: 'Ninhadas e Cruzamentos Pit Monster',
    description: `Acompanhe os cruzamentos, ninhadas e filhotes individuais da ${settings.brand_name} em ${settings.location_label}.`,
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
            <span className="eyebrow">Cruzamentos &amp; Planejamento</span>
            <h1 className="section-title text-metallic">Ninhadas</h1>
            <p className="section-subtitle">
              Acompanhe nossos cruzamentos (Pai × Mãe), nascimentos e disponibilidade individual de cada filhote.
            </p>
          </div>
          <Link to="/reserva" className="btn btn-primary btn-sm">
            <CalendarCheck size={15} aria-hidden="true" />
            Entrar na Fila de Reserva
          </Link>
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
                <div className="card__body form-stack" style={{ gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge--blue">{LABELS.litterStatus[litter.status]}</span>
                    {litter.birth_date && (
                      <span className="text-muted" style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Calendar size={13} aria-hidden="true" />
                        {formatDatePtBr(litter.birth_date)}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display" style={{ margin: 0, fontSize: '1.4rem' }}>
                    <Link to={`/ninhadas/${litter.slug}`}>{litter.name}</Link>
                  </h2>

                  <ParentagePair
                    sire={litter.sire}
                    dam={litter.dam}
                    sireName={litter.sire_name}
                    damName={litter.dam_name}
                    variant="compact"
                  />

                  {litter.description && (
                    <p className="text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
                      {litter.description}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                    <Link to={`/ninhadas/${litter.slug}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                      Ver filhotes ({litter.puppies?.length ?? 0})
                    </Link>
                    {litter.status !== 'encerrada' && (
                      <Link to={`/reserva?ninhada=${litter.id}`} className="btn btn-primary btn-sm">
                        Reservar
                      </Link>
                    )}
                    <a
                      href={buildWhatsAppUrl(WHATSAPP_MESSAGES.litter(litter.name), settings.whatsapp_number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-whatsapp btn-sm"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Nenhuma ninhada publicada no momento</h2>
            <p>Faça uma pré-reserva na fila de espera ou fale conosco no WhatsApp para saber das próximas ninhadas.</p>
            <Link to="/reserva" className="btn btn-primary btn-sm">
              <CalendarCheck size={15} aria-hidden="true" />
              Entrar na Lista de Espera
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
