import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Flame,
  HeartHandshake,
  Instagram,
  MapPin,
  MessageCircle,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { AnimalCard } from '@/components/common/AnimalCard';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import {
  fetchPublishedAnimals,
  fetchPublishedGallery,
  fetchPublishedLitters,
  fetchPublishedTestimonials,
} from '@/services/publicApi';
import type { Animal, GalleryItem, Litter, Testimonial } from '@/types/domain';
import { formatDatePtBr, LABELS } from '@/utils/format';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function HomePage() {
  const { settings, isBackendConfigured } = useSite();
  const [puppies, setPuppies] = useState<Animal[]>([]);
  const [adults, setAdults] = useState<Animal[]>([]);
  const [litters, setLitters] = useState<Litter[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(isBackendConfigured);

  useSeo({
    title: `${settings.brand_name} | Pit Monster em ${settings.location_label}`,
    description: settings.seo_description,
    image: settings.hero_image_url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: settings.brand_name,
      description: settings.seo_description,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Porto Alegre',
        addressRegion: 'RS',
        addressCountry: 'BR',
      },
      sameAs: [BRAND_CONSTANTS.instagramUrl],
    },
  });

  useEffect(() => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadHome() {
      setLoading(true);
      try {
        const [pupData, adultData, litterData, galleryData, testData] = await Promise.all([
          fetchPublishedAnimals({ category: 'filhote', limit: 6 }),
          fetchPublishedAnimals({ category: 'adulto', limit: 6 }),
          fetchPublishedLitters(3),
          fetchPublishedGallery(undefined, 6),
          fetchPublishedTestimonials(3),
        ]);
        if (!cancelled) {
          setPuppies(pupData);
          setAdults(adultData);
          setLitters(litterData);
          setGallery(galleryData);
          setTestimonials(testData);
        }
      } catch {
        // Falhas de rede exibem estado limpo sem dados fictícios
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadHome();
    return () => {
      cancelled = true;
    };
  }, [isBackendConfigured]);

  const logoSrc = settings.logo_url || BRAND_CONSTANTS.defaultLogoPath;
  const whatsappUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  return (
    <>
      {/* HERO BANNER */}
      <section className="hero">
        {settings.hero_image_url && (
          <img
            src={settings.hero_image_url}
            alt="Pit Monster oficial da Preto Bulls Kennels"
            className="hero__bg-img"
          />
        )}
        <div className="hero__scrim" aria-hidden="true" />
        <div className="container hero__grid">
          <div>
            <span className="eyebrow">
              <Flame size={14} aria-hidden="true" />
              Pit Monster • Rio Grande do Sul
            </span>
            <h1 className="hero__title text-metallic">{settings.brand_name}</h1>
            <p className="hero__subtitle">{settings.subtitle}</p>

            <div className="hero__meta">
              <span>
                <MapPin size={16} style={{ color: '#00c2ff' }} aria-hidden="true" />
                {settings.location_label}
              </span>
              <span>
                <Instagram size={16} style={{ color: '#00c2ff' }} aria-hidden="true" />
                {settings.instagram_handle}
              </span>
            </div>

            <div className="hero__actions">
              <Link to="/filhotes" className="btn btn-primary">
                CONHEÇA NOSSOS CÃES
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/contato" className="btn btn-secondary">
                FALE CONOSCO
              </Link>
            </div>
          </div>

          <div className="hero__emblem-card">
            <img src={logoSrc} alt={`Logotipo oficial ${settings.brand_name}`} />
            <p
              className="font-display text-metallic"
              style={{ margin: '0 0 0.3rem', fontSize: '1.35rem', fontWeight: 700, letterSpacing: '0.1em' }}
            >
              PIT MONSTER • RS
            </p>
            <p className="text-muted" style={{ fontSize: '0.88rem', margin: '0 0 1.2rem' }}>
              Estrutura imponente, sangue de respeito e atendimento direto em {settings.location_label}.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ width: '100%' }}
            >
              <MessageCircle size={17} aria-hidden="true" />
              WhatsApp {BRAND_CONSTANTS.whatsappDisplay}
            </a>
          </div>
        </div>
      </section>

      {/* FAIXA PIT MONSTER */}
      <div className="monster-strip">
        <div className="container monster-strip__grid">
          <div className="monster-pillar">
            <Flame size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Pit Monster</strong>
              <span>Estrutura pesada e presença marcante</span>
            </div>
          </div>
          <div className="monster-pillar">
            <Shield size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Criação Responsável</strong>
              <span>Manejo sério e transparência real</span>
            </div>
          </div>
          <div className="monster-pillar">
            <Award size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Linhagem &amp; Pedigree</strong>
              <span>Informações sempre documentadas</span>
            </div>
          </div>
          <div className="monster-pillar">
            <MapPin size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Porto Alegre – RS</strong>
              <span>Orgulho gaúcho para todo o Brasil</span>
            </div>
          </div>
        </div>
      </div>

      {/* APRESENTAÇÃO DO CANIL */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Sobre o Canil</span>
              <h2 className="section-title">{settings.about_title}</h2>
              <p className="section-subtitle">{settings.about_text}</p>
            </div>
          </div>

          <div className="grid-cards">
            <div className="card">
              <div className="card__body">
                <Award size={26} style={{ color: '#60a5fa' }} aria-hidden="true" />
                <h3 className="font-heading" style={{ marginTop: '0.85rem' }}>Seleção e Estrutura</h3>
                <p className="text-muted" style={{ marginBottom: 0 }}>
                  Trabalho voltado à tipicidade, temperamento equilibrado e acompanhamento documentado de cada
                  exemplar Pit Monster.
                </p>
              </div>
            </div>
            <div className="card">
              <div className="card__body">
                <ShieldCheck size={26} style={{ color: '#60a5fa' }} aria-hidden="true" />
                <h3 className="font-heading" style={{ marginTop: '0.85rem' }}>Transparência Real</h3>
                <p className="text-muted" style={{ marginBottom: 0 }}>
                  Informações de linhagem, pedigree, vacinação e acompanhamento veterinário são apresentadas
                  somente quando oficialmente confirmadas e documentadas.
                </p>
              </div>
            </div>
            <div className="card">
              <div className="card__body">
                <HeartHandshake size={26} style={{ color: '#60a5fa' }} aria-hidden="true" />
                <h3 className="font-heading" style={{ marginTop: '0.85rem' }}>Suporte ao Tutor</h3>
                <p className="text-muted" style={{ marginBottom: 0 }}>
                  Contato direto via WhatsApp para esclarecer dúvidas sobre disponibilidade, adaptação e rotina
                  dos filhotes e cães adultos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FILHOTES DISPONÍVEIS */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Catálogo Atualizado</span>
              <h2 className="section-title">Filhotes Disponíveis</h2>
            </div>
            <Link to="/filhotes" className="btn btn-secondary btn-sm">
              Ver todos os filhotes <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <p className="text-muted">Carregando filhotes publicados…</p>
          ) : puppies.length > 0 ? (
            <div className="grid-cards">
              {puppies.map((animal) => (
                <AnimalCard key={animal.id} animal={animal} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Nenhum filhote disponível no momento</h3>
              <p>
                Entre em contato pelo WhatsApp para consultar reservas e previsão das próximas ninhadas da{' '}
                {settings.brand_name}.
              </p>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
                <MessageCircle size={15} aria-hidden="true" />
                Consultar disponibilidade
              </a>
            </div>
          )}
        </div>
      </section>

      {/* CÃES ADULTOS */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Plantel &amp; Exemplares</span>
              <h2 className="section-title">Cães Adultos</h2>
            </div>
            <Link to="/adultos" className="btn btn-secondary btn-sm">
              Ver todos os adultos <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <p className="text-muted">Carregando cães adultos…</p>
          ) : adults.length > 0 ? (
            <div className="grid-cards">
              {adults.map((animal) => (
                <AnimalCard key={animal.id} animal={animal} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Nenhum cão adulto publicado no momento</h3>
              <p>Os exemplares cadastrados e publicados no banco de dados aparecerão automaticamente aqui.</p>
            </div>
          )}
        </div>
      </section>

      {/* NINHADAS */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Planejamento &amp; Acompanhamento</span>
              <h2 className="section-title">Ninhadas</h2>
            </div>
            <Link to="/ninhadas" className="btn btn-secondary btn-sm">
              Ver todas as ninhadas <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {litters.length > 0 ? (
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
                    <h3 className="font-heading" style={{ margin: '0.7rem 0 0.35rem' }}>
                      <Link to={`/ninhadas/${litter.slug}`}>{litter.name}</Link>
                    </h3>
                    {litter.birth_date && (
                      <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0 0 0.5rem' }}>
                        Nascimento: {formatDatePtBr(litter.birth_date)}
                      </p>
                    )}
                    {(litter.sire_name || litter.dam_name) && (
                      <p className="text-muted" style={{ fontSize: '0.86rem', margin: '0 0 0.85rem' }}>
                        {litter.sire_name ? `Pai: ${litter.sire_name}` : ''}
                        {litter.sire_name && litter.dam_name ? ' × ' : ''}
                        {litter.dam_name ? `Mãe: ${litter.dam_name}` : ''}
                      </p>
                    )}
                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <Link to={`/ninhadas/${litter.slug}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                        Ver filhotes ({litter.puppies?.length ?? 0})
                      </Link>
                      <a
                        href={buildWhatsAppUrl(WHATSAPP_MESSAGES.litter(litter.name), settings.whatsapp_number)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp btn-sm"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Nenhuma ninhada publicada no momento</h3>
              <p>Acompanhe nossas novidades pelo Instagram {settings.instagram_handle} ou fale no WhatsApp.</p>
            </div>
          )}
        </div>
      </section>

      {/* GALERIA */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Registros Oficiais</span>
              <h2 className="section-title">Galeria de Fotografias</h2>
            </div>
            <Link to="/galeria" className="btn btn-secondary btn-sm">
              Abrir galeria completa <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {gallery.length > 0 ? (
            <div className="grid-cards">
              {gallery.map((item) => (
                <figure key={item.id} className="card" style={{ margin: 0 }}>
                  <div className="animal-card__media">
                    <img src={item.public_url} alt={item.alt_text} loading="lazy" />
                  </div>
                  <figcaption className="card__body">
                    <span className="badge badge--neutral">{LABELS.galleryCategory[item.category]}</span>
                    <h3 className="font-heading" style={{ margin: '0.55rem 0 0.2rem', fontSize: '1rem' }}>
                      {item.title}
                    </h3>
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
              <h3>Galeria em atualização</h3>
              <p>Em breve novas fotografias oficiais do plantel e da estrutura do canil estarão disponíveis aqui.</p>
            </div>
          )}
        </div>
      </section>

      {/* DEPOIMENTOS REAIS */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Clientes &amp; Tutores</span>
              <h2 className="section-title">Depoimentos Reais</h2>
            </div>
            <Link to="/depoimentos" className="btn btn-secondary btn-sm">
              Ver depoimentos <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid-cards">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="card" style={{ margin: 0 }}>
                  <div className="card__body">
                    <p style={{ marginTop: 0, fontStyle: 'italic' }}>“{t.content}”</p>
                    <footer className="text-muted" style={{ fontSize: '0.86rem' }}>
                      <strong style={{ color: '#f8fafc' }}>{t.client_name}</strong>
                      {t.client_city ? ` • ${t.client_city}` : ''}
                      {t.animal_reference ? ` — Tutor(a) de ${t.animal_reference}` : ''}
                    </footer>
                  </div>
                </blockquote>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Depoimentos autorizados em breve</h3>
              <p>
                Publicamos exclusivamente depoimentos reais de clientes que concederam autorização expressa para
                divulgação.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* CTA CONTATO */}
      <section className="section">
        <div className="container">
          <div
            className="card"
            style={{
              padding: '2.5rem',
              textAlign: 'center',
              borderColor: 'rgba(77, 163, 255, 0.35)',
            }}
          >
            <span className="eyebrow">Atendimento Direto</span>
            <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
              Pronto para conhecer a {settings.brand_name}?
            </h2>
            <p className="text-muted" style={{ maxWidth: '620px', margin: '0.75rem auto 1.6rem' }}>
              Tire dúvidas sobre filhotes disponíveis, ninhadas, linhagem e visitas agendadas em{' '}
              {settings.location_label}.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <MessageCircle size={17} aria-hidden="true" />
                Conversar no WhatsApp
              </a>
              <Link to="/contato" className="btn btn-primary">
                Formulário de Contato
              </Link>
              <a
                href={BRAND_CONSTANTS.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <Instagram size={17} aria-hidden="true" />
                {settings.instagram_handle}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
