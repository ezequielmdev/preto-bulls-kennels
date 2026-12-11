import { Link } from 'react-router-dom';
import { Crown, ImageOff } from 'lucide-react';
import type { AnimalParentSummary } from '@/types/domain';

interface ParentagePairProps {
  sire?: AnimalParentSummary | null;
  dam?: AnimalParentSummary | null;
  sireName?: string | null;
  damName?: string | null;
  variant?: 'compact' | 'showcase';
}

export function ParentagePair({
  sire,
  dam,
  sireName,
  damName,
  variant = 'compact',
}: ParentagePairProps) {
  const resolvedSireName = sire?.name ?? sireName ?? null;
  const resolvedDamName = dam?.name ?? damName ?? null;

  if (!resolvedSireName && !resolvedDamName) {
    return null;
  }

  if (variant === 'compact') {
    return (
      <div className="parentage-compact" aria-label="Parentesco do exemplar (Pai e Mãe)">
        <div className="parentage-compact__label">Cruzamento • Pai × Mãe</div>
        <div className="parentage-compact__grid">
          <div className="parentage-mini">
            {sire?.primary_image_url ? (
              <img
                src={sire.primary_image_url}
                alt={`Pai: ${resolvedSireName ?? 'Padreador'}`}
                className="parentage-mini__img"
                loading="lazy"
              />
            ) : (
              <div className="parentage-mini__placeholder" aria-hidden="true">
                <Crown size={14} />
              </div>
            )}
            <div className="parentage-mini__meta">
              <span className="parentage-mini__role">Pai</span>
              {sire ? (
                <Link to={`/animais/${sire.slug}`} className="parentage-mini__name">
                  {sire.name}
                </Link>
              ) : (
                <span className="parentage-mini__name">{resolvedSireName ?? 'A informar'}</span>
              )}
            </div>
          </div>

          <span className="parentage-compact__x" aria-hidden="true">
            ×
          </span>

          <div className="parentage-mini">
            {dam?.primary_image_url ? (
              <img
                src={dam.primary_image_url}
                alt={`Mãe: ${resolvedDamName ?? 'Matriz'}`}
                className="parentage-mini__img"
                loading="lazy"
              />
            ) : (
              <div className="parentage-mini__placeholder" aria-hidden="true">
                <Crown size={14} />
              </div>
            )}
            <div className="parentage-mini__meta">
              <span className="parentage-mini__role">Mãe</span>
              {dam ? (
                <Link to={`/animais/${dam.slug}`} className="parentage-mini__name">
                  {dam.name}
                </Link>
              ) : (
                <span className="parentage-mini__name">{resolvedDamName ?? 'A informar'}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="parentage-showcase" aria-label="Pais do exemplar (Padreador e Matriz)">
      <div className="parentage-showcase__card">
        <div className="parentage-showcase__media">
          {sire?.primary_image_url ? (
            <img src={sire.primary_image_url} alt={`Padreador ${resolvedSireName ?? ''}`} loading="lazy" />
          ) : (
            <div className="animal-card__placeholder">
              <ImageOff size={28} aria-hidden="true" />
              <span style={{ fontSize: '0.78rem' }}>Foto do padreador em breve</span>
            </div>
          )}
          <span className="badge badge--blue parentage-showcase__badge">Padreador • Pai</span>
        </div>
        <div className="parentage-showcase__body">
          <h3 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
            {resolvedSireName ?? 'Não informado'}
          </h3>
          {(sire?.bloodline_tag || sire?.color_coat) && (
            <p className="text-muted" style={{ margin: '0.25rem 0 0', fontSize: '0.82rem' }}>
              {[sire?.bloodline_tag, sire?.color_coat].filter(Boolean).join(' • ')}
            </p>
          )}
          {sire && (
            <Link
              to={`/animais/${sire.slug}`}
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '0.75rem', width: '100%' }}
            >
              Ver Padreador no Plantel
            </Link>
          )}
        </div>
      </div>

      <div className="parentage-showcase__vs" aria-hidden="true">
        <span>×</span>
      </div>

      <div className="parentage-showcase__card">
        <div className="parentage-showcase__media">
          {dam?.primary_image_url ? (
            <img src={dam.primary_image_url} alt={`Matriz ${resolvedDamName ?? ''}`} loading="lazy" />
          ) : (
            <div className="animal-card__placeholder">
              <ImageOff size={28} aria-hidden="true" />
              <span style={{ fontSize: '0.78rem' }}>Foto da matriz em breve</span>
            </div>
          )}
          <span className="badge badge--blue parentage-showcase__badge">Matriz • Mãe</span>
        </div>
        <div className="parentage-showcase__body">
          <h3 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
            {resolvedDamName ?? 'Não informada'}
          </h3>
          {(dam?.bloodline_tag || dam?.color_coat) && (
            <p className="text-muted" style={{ margin: '0.25rem 0 0', fontSize: '0.82rem' }}>
              {[dam?.bloodline_tag, dam?.color_coat].filter(Boolean).join(' • ')}
            </p>
          )}
          {dam && (
            <Link
              to={`/animais/${dam.slug}`}
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '0.75rem', width: '100%' }}
            >
              Ver Matriz no Plantel
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
