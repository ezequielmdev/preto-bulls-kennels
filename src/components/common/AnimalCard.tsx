import { Link } from 'react-router-dom';
import { Calendar, ImageOff, MessageCircle } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import type { Animal } from '@/types/domain';
import { calculateAgeLabel, formatPriceBrl, LABELS } from '@/utils/format';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function AnimalCard({ animal }: { animal: Animal }) {
  const { settings } = useSite();
  const primaryImage =
    animal.media?.find((m) => m.is_primary && m.media_type === 'image') ??
    animal.media?.find((m) => m.media_type === 'image');

  const ageLabel = calculateAgeLabel(animal.birth_date);
  const priceFormatted = animal.show_price ? formatPriceBrl(animal.price_cents) : null;
  const waMsg =
    animal.category === 'filhote'
      ? WHATSAPP_MESSAGES.puppy(animal.name)
      : WHATSAPP_MESSAGES.adult(animal.name);
  const waUrl = buildWhatsAppUrl(waMsg, settings.whatsapp_number);

  return (
    <article className="card">
      <Link to={`/animais/${animal.slug}`} className="animal-card__media" style={{ display: 'block' }}>
        {primaryImage ? (
          <img
            src={primaryImage.public_url}
            alt={primaryImage.alt_text || `${animal.name} — ${LABELS.category[animal.category]}`}
            loading="lazy"
          />
        ) : (
          <div className="animal-card__placeholder">
            <ImageOff size={32} aria-hidden="true" />
            <span style={{ fontSize: '0.82rem' }}>Fotografia oficial em breve</span>
          </div>
        )}
        <div className="animal-card__badges">
          <span className={`badge badge--${animal.availability}`}>
            {LABELS.availability[animal.availability]}
          </span>
          <span className="badge badge--blue">{LABELS.sex[animal.sex]}</span>
        </div>
      </Link>

      <div className="card__body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
          <h3 className="font-heading" style={{ margin: 0, fontSize: '1.12rem' }}>
            <Link to={`/animais/${animal.slug}`}>{animal.name}</Link>
          </h3>
          <span className="text-muted" style={{ fontSize: '0.78rem', textTransform: 'uppercase' }}>
            {LABELS.category[animal.category]}
          </span>
        </div>

        <p
          className="text-muted"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            margin: '0.45rem 0 0.75rem',
            fontSize: '0.86rem',
          }}
        >
          <Calendar size={14} aria-hidden="true" />
          <span>Idade: {ageLabel}</span>
        </p>

        {animal.description && (
          <p
            className="text-muted"
            style={{
              fontSize: '0.9rem',
              margin: '0 0 1rem',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {animal.description}
          </p>
        )}

        {priceFormatted && (
          <p style={{ margin: '0 0 0.9rem', fontWeight: 700, color: '#93c5fd', fontSize: '1.05rem' }}>
            {priceFormatted}
          </p>
        )}

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to={`/animais/${animal.slug}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
            Ver detalhes
          </Link>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
            aria-label={`Tenho interesse em ${animal.name} pelo WhatsApp`}
          >
            <MessageCircle size={14} aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}
