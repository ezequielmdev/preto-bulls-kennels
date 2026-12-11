import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Dna,
  FileCheck2,
  ImageOff,
  MessageCircle,
  Share2,
  Stethoscope,
  Syringe,
} from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedAnimalBySlug } from '@/services/publicApi';
import type { Animal } from '@/types/domain';
import { calculateAgeLabel, formatDatePtBr, formatPriceBrl, LABELS } from '@/utils/format';
import { buildWhatsAppUrl, isSafeHttpsUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function AnimalDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSite();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchPublishedAnimalBySlug(slug!);
        if (!cancelled) {
          setAnimal(data);
          setSelectedMediaIdx(0);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar animal.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const primaryImage = animal?.media?.find((m) => m.media_type === 'image')?.public_url ?? null;

  useSeo({
    title: animal ? `${animal.name} — ${LABELS.category[animal.category]}` : 'Detalhes do Exemplar',
    description:
      animal?.description ||
      (animal ? `${animal.name}, ${LABELS.category[animal.category]} Pit Monster na ${settings.brand_name}.` : undefined),
    image: primaryImage,
    type: 'product',
    jsonLd: animal
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: animal.name,
          category: LABELS.category[animal.category],
          description: animal.description || undefined,
          image: primaryImage || undefined,
          brand: { '@type': 'Brand', name: settings.brand_name },
        }
      : null,
  });

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <p className="text-muted">Carregando informações do exemplar…</p>
        </div>
      </section>
    );
  }

  if (error || !animal) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty-state">
            <h1>Exemplar não encontrado</h1>
            <p>{error ?? 'Este anúncio não existe ou não está mais publicado.'}</p>
            <Link to="/filhotes" className="btn btn-primary btn-sm">
              <ArrowLeft size={15} aria-hidden="true" />
              Voltar ao catálogo
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const mediaList = animal.media ?? [];
  const activeMedia = mediaList[selectedMediaIdx] ?? null;
  const ageLabel = calculateAgeLabel(animal.birth_date);
  const priceLabel = animal.show_price ? formatPriceBrl(animal.price_cents) : null;
  const waMessage =
    animal.category === 'filhote'
      ? WHATSAPP_MESSAGES.puppy(animal.name)
      : WHATSAPP_MESSAGES.adult(animal.name);
  const waUrl = buildWhatsAppUrl(waMessage, settings.whatsapp_number);

  async function handleShareAnimal() {
    if (!animal) return;
    const shareUrl = window.location.href;
    const shareTitle = `${animal.name} — ${settings.brand_name}`;
    const shareText = `Conheça ${animal.name} (${LABELS.category[animal.category]} Pit Monster) na ${settings.brand_name}!`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // Usuário cancelou ou navegador recusou share nativo — cai no fallback abaixo
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      // Fallback silencioso
    }
  }

  return (
    <section className="section">
      <div className="container">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link
            to={animal.category === 'filhote' ? '/filhotes' : '/adultos'}
            className="btn btn-secondary btn-sm"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Voltar para {animal.category === 'filhote' ? 'Filhotes' : 'Cães Adultos'}
          </Link>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Galeria */}
          <div>
            <div className="card">
              <div className="animal-card__media" style={{ aspectRatio: '4 / 3' }}>
                {activeMedia ? (
                  activeMedia.media_type === 'video' ? (
                    <video
                      src={activeMedia.public_url}
                      controls
                      preload="metadata"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <img
                      src={activeMedia.public_url}
                      alt={activeMedia.alt_text || `${animal.name} — foto ${selectedMediaIdx + 1}`}
                    />
                  )
                ) : (
                  <div className="animal-card__placeholder">
                    <ImageOff size={42} aria-hidden="true" />
                    <span>Fotografias oficiais ainda não adicionadas</span>
                  </div>
                )}
              </div>
            </div>

            {mediaList.length > 1 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))',
                  gap: '0.6rem',
                  marginTop: '0.75rem',
                }}
              >
                {mediaList.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMediaIdx(idx)}
                    aria-label={`Ver mídia ${idx + 1} de ${animal.name}`}
                    style={{
                      padding: 0,
                      borderRadius: '8px',
                      overflow: 'hidden',
                      aspectRatio: '1',
                      cursor: 'pointer',
                      border:
                        idx === selectedMediaIdx
                          ? '2px solid #4da3ff'
                          : '1px solid rgba(148, 163, 184, 0.25)',
                      background: '#080c14',
                    }}
                  >
                    {m.media_type === 'video' ? (
                      <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>Vídeo</span>
                    ) : (
                      <img
                        src={m.public_url}
                        alt={m.alt_text || `Miniatura ${idx + 1}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            {animal.video_url && isSafeHttpsUrl(animal.video_url) && (
              <div className="alert alert--info" style={{ marginTop: '1rem' }}>
                <strong>Vídeo adicional: </strong>
                <a
                  href={animal.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'underline', color: '#93c5fd' }}
                >
                  Assistir vídeo externo
                </a>
              </div>
            )}
          </div>

          {/* Informações */}
          <div className="card">
            <div className="card__body">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <span className={`badge badge--${animal.availability}`}>
                  {LABELS.availability[animal.availability]}
                </span>
                <span className="badge badge--blue">{LABELS.category[animal.category]}</span>
                <span className="badge badge--neutral">{LABELS.sex[animal.sex]}</span>
              </div>

              <h1 className="section-title text-metallic" style={{ marginTop: 0 }}>
                {animal.name}
              </h1>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '0.85rem',
                  margin: '1.25rem 0',
                  padding: '1rem',
                  background: 'rgba(255, 255, 255, 0.025)',
                  borderRadius: '10px',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                }}
              >
                <div>
                  <span className="text-muted" style={{ fontSize: '0.76rem', display: 'block' }}>
                    DATA DE NASCIMENTO
                  </span>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Calendar size={14} aria-hidden="true" />
                    {formatDatePtBr(animal.birth_date)}
                  </strong>
                </div>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.76rem', display: 'block' }}>
                    IDADE ATUAL
                  </span>
                  <strong>{ageLabel}</strong>
                </div>
                {animal.litter && (
                  <div>
                    <span className="text-muted" style={{ fontSize: '0.76rem', display: 'block' }}>
                      NINHADA
                    </span>
                    <Link to={`/ninhadas/${animal.litter.slug}`} style={{ color: '#93c5fd', fontWeight: 600 }}>
                      {animal.litter.name}
                    </Link>
                  </div>
                )}
              </div>

              {priceLabel && (
                <p style={{ fontSize: '1.45rem', fontWeight: 800, color: '#93c5fd', margin: '0 0 1rem' }}>
                  {priceLabel}
                </p>
              )}

              {animal.description && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <h2 className="font-heading" style={{ fontSize: '0.92rem', textTransform: 'uppercase' }}>
                    Descrição
                  </h2>
                  <p style={{ whiteSpace: 'pre-line', marginTop: '0.35rem' }}>{animal.description}</p>
                </div>
              )}

              {/* Informações documentadas (nunca inventadas) */}
              <div className="form-stack" style={{ marginBottom: '1.5rem' }}>
                {animal.lineage_info && (
                  <div className="alert">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Dna size={16} style={{ color: '#60a5fa' }} aria-hidden="true" />
                      Linhagem
                    </strong>
                    <p className="text-muted" style={{ margin: '0.35rem 0 0', whiteSpace: 'pre-line' }}>
                      {animal.lineage_info}
                    </p>
                  </div>
                )}

                {animal.pedigree_documented && (
                  <div className="alert">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <FileCheck2 size={16} style={{ color: '#60a5fa' }} aria-hidden="true" />
                      Pedigree Documentado
                    </strong>
                    <p className="text-muted" style={{ margin: '0.35rem 0 0', whiteSpace: 'pre-line' }}>
                      {animal.pedigree_info || 'Documentação de pedigree confirmada pelo canil.'}
                    </p>
                  </div>
                )}

                {animal.vaccination_confirmed && (
                  <div className="alert">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Syringe size={16} style={{ color: '#6ee7b7' }} aria-hidden="true" />
                      Vacinação Confirmada
                    </strong>
                    <p className="text-muted" style={{ margin: '0.35rem 0 0', whiteSpace: 'pre-line' }}>
                      {animal.vaccination_info || 'Protocolo vacinal confirmado mediante carteira veterinária.'}
                    </p>
                  </div>
                )}

                {animal.veterinary_confirmed && (
                  <div className="alert">
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Stethoscope size={16} style={{ color: '#6ee7b7' }} aria-hidden="true" />
                      Acompanhamento Veterinário Confirmado
                    </strong>
                    <p className="text-muted" style={{ margin: '0.35rem 0 0', whiteSpace: 'pre-line' }}>
                      {animal.veterinary_info || 'Acompanhamento veterinário registrado pelo canil.'}
                    </p>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                  style={{ width: '100%' }}
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Tenho interesse em {animal.name} (WhatsApp)
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => void handleShareAnimal()}
                >
                  {copiedLink ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                  {copiedLink ? 'Link copiado para compartilhar!' : `Compartilhar ${animal.name}`}
                </button>
              </div>

              <p
                className="text-muted"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.8rem',
                  marginTop: '0.85rem',
                  marginBottom: 0,
                }}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                Atendimento direto com a {settings.brand_name} em {settings.location_label}.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
