import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CalendarCheck, MessageCircle } from 'lucide-react';
import { AnimalCard } from '@/components/common/AnimalCard';
import { ParentagePair } from '@/components/common/ParentagePair';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedLitterBySlug } from '@/services/publicApi';
import type { Litter } from '@/types/domain';
import { formatDatePtBr, LABELS } from '@/utils/format';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function LitterDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSite();
  const [litter, setLitter] = useState<Litter | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchPublishedLitterBySlug(slug!);
        if (!cancelled) setLitter(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useSeo({
    title: litter ? `Ninhada ${litter.name}` : 'Detalhes da Ninhada',
    description: litter?.description ?? undefined,
    image: litter?.cover_image_url,
  });

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <p className="text-muted">Carregando ninhada…</p>
        </div>
      </section>
    );
  }

  if (!litter) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty-state">
            <h1>Ninhada não encontrada</h1>
            <Link to="/ninhadas" className="btn btn-primary btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              Voltar às ninhadas
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const waUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.litter(litter.name), settings.whatsapp_number);

  return (
    <section className="section">
      <div className="container">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link to="/ninhadas" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} aria-hidden="true" />
            Voltar às ninhadas
          </Link>
        </div>

        <div className="card" style={{ marginBottom: '2.25rem' }}>
          <div className="grid-2" style={{ gap: 0 }}>
            {litter.cover_image_url && (
              <div className="animal-card__media" style={{ minHeight: '280px' }}>
                <img src={litter.cover_image_url} alt={`Ninhada ${litter.name}`} />
              </div>
            )}
            <div className="card__body form-stack" style={{ padding: '1.75rem' }}>
              <div>
                <span className="badge badge--blue">{LABELS.litterStatus[litter.status]}</span>
                <h1 className="section-title text-metallic" style={{ marginTop: '0.65rem' }}>
                  {litter.name}
                </h1>
              </div>

              {litter.birth_date && (
                <p className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  <Calendar size={15} aria-hidden="true" />
                  Nascimento: {formatDatePtBr(litter.birth_date)}
                </p>
              )}

              {litter.description && <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{litter.description}</p>}

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                {litter.status !== 'encerrada' && (
                  <Link to={`/reserva?ninhada=${litter.id}`} className="btn btn-primary">
                    <CalendarCheck size={16} aria-hidden="true" />
                    Solicitar Pré-Reserva nesta Ninhada
                  </Link>
                )}
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                  <MessageCircle size={16} aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Pais da Ninhada com fotos */}
        {(litter.sire || litter.dam || litter.sire_name || litter.dam_name) && (
          <div style={{ marginBottom: '2.75rem' }}>
            <h2 className="section-title" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.2rem)', marginBottom: '1.25rem' }}>
              Cruzamento • Pai × Mãe
            </h2>
            <ParentagePair
              sire={litter.sire}
              dam={litter.dam}
              sireName={litter.sire_name}
              damName={litter.dam_name}
              variant="showcase"
            />
          </div>
        )}

        <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>
          Filhotes desta Ninhada ({litter.puppies?.length ?? 0})
        </h2>

        {litter.puppies && litter.puppies.length > 0 ? (
          <div className="grid-cards">
            {litter.puppies.map((puppy) => (
              <AnimalCard key={puppy.id} animal={puppy} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Filhotes individuais em breve</h3>
            <p>Garanta prioridade na escolha fazendo sua pré-reserva para esta ninhada.</p>
            <Link to={`/reserva?ninhada=${litter.id}`} className="btn btn-primary btn-sm">
              <CalendarCheck size={14} aria-hidden="true" />
              Reservar nesta ninhada
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
