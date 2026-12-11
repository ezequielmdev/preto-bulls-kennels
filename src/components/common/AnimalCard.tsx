import { Link } from 'react-router-dom';
import { Calendar, CalendarCheck, Crown, ImageOff, MessageCircle } from 'lucide-react';
import { ParentagePair } from '@/components/common/ParentagePair';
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
  const isPuppy = animal.category === 'filhote';
  const isPlantelAdult = animal.category === 'adulto' && (animal.is_plantel || animal.availability === 'indisponivel');

  const waMsg = isPuppy
    ? WHATSAPP_MESSAGES.puppy(animal.name)
    : WHATSAPP_MESSAGES.adult(animal.name);
  const waUrl = buildWhatsAppUrl(waMsg, settings.whatsapp_number);

  const plantelRoleLabel = animal.sex === 'macho' ? 'Padreador' : 'Matriz';

  return (
    <article className="card animal-card">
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
          {isPlantelAdult ? (
            <span className="badge badge--blue">
              <Crown size={11} aria-hidden="true" />
              {plantelRoleLabel}
            </span>
          ) : (
            <span className={`badge badge--${animal.availability}`}>
              {LABELS.availability[animal.availability]}
            </span>
          )}
          <span className="badge badge--neutral">{LABELS.sex[animal.sex]}</span>
        </div>
      </Link>

      <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '0.04em' }}>
            <Link to={`/animais/${animal.slug}`}>{animal.name}</Link>
          </h3>
          <span className="text-muted" style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
            {animal.bloodline_tag || LABELS.category[animal.category]}
          </span>
        </div>

        <div className="animal-card__specs">
          <span>
            <Calendar size={13} aria-hidden="true" />
            {ageLabel}
          </span>
          {animal.color_coat && <span>• {animal.color_coat}</span>}
          {animal.weight_kg && <span>• {animal.weight_kg}</span>}
        </div>

        {/* Parentesco visual (Pai × Mãe com imagens) especialmente em filhotes */}
        {(animal.sire || animal.dam || animal.sire_name || animal.dam_name) && (
          <ParentagePair
            sire={animal.sire}
            dam={animal.dam}
            sireName={animal.sire_name}
            damName={animal.dam_name}
            variant="compact"
          />
        )}

        {animal.description && (
          <p
            className="text-muted"
            style={{
              fontSize: '0.88rem',
              margin: 0,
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
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--accent-gold-bright)', fontSize: '1.12rem' }}>
            {priceFormatted}
          </p>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '0.25rem' }}>
          <Link to={`/animais/${animal.slug}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
            Ver perfil
          </Link>
          {isPuppy && animal.availability === 'disponivel' && (
            <Link
              to={`/reserva?filhote=${animal.id}`}
              className="btn btn-primary btn-sm"
              aria-label={`Reservar ${animal.name}`}
            >
              <CalendarCheck size={14} aria-hidden="true" />
              Reservar
            </Link>
          )}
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
