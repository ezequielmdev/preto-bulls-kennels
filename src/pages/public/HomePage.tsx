import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Crown,
  Flame,
  HeartHandshake,
  Instagram,
  MapPin,
  MessageCircle,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { AnimalCard } from '@/components/common/AnimalCard';
import { ParentagePair } from '@/components/common/ParentagePair';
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
  const [plantel, setPlantel] = useState<Animal[]>([]);
  const [plantelTab, setPlantelTab] = useState<'todos' | 'macho' | 'femea'>('todos');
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
        const [pupData, plantelData, litterData, galleryData, testData] = await Promise.all([
          fetchPublishedAnimals({ category: 'filhote', limit: 6 }),
          fetchPublishedAnimals({ plantelOnly: true, limit: 8 }),
          fetchPublishedLitters(3),
          fetchPublishedGallery(undefined, 6),
          fetchPublishedTestimonials(3),
        ]);
        if (!cancelled) {
          setPuppies(pupData);
          setPlantel(plantelData);
          setLitters(litterData);
          setGallery(galleryData);
          setTestimonials(testData);
        }
      } catch {
        // Estado limpo sem dados fictícios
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
  const visiblePlantel =
    plantelTab === 'todos' ? plantel : plantel.filter((d) => d.sex === plantelTab);

  return (
    <>
      {/* 1. HERO CINEMATOGRÁFICO PIT MONSTER */}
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
              <Link to="/reserva" className="btn btn-secondary">
                <CalendarCheck size={16} aria-hidden="true" />
                RESERVAR FILHOTE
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
              Genética selecionada, estrutura pesada e criação responsável em {settings.location_label}.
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

      {/* 2. FAIXA PIT MONSTER */}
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
            <Crown size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Plantel Selecionado</strong>
              <span>Padreadores e Matrizes de impacto</span>
            </div>
          </div>
          <div className="monster-pillar">
            <Shield size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Criação Responsável</strong>
              <span>Transparência e acompanhamento real</span>
            </div>
          </div>
          <div className="monster-pillar">
            <MapPin size={24} style={{ color: '#00c2ff', flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong>Porto Alegre – RS</strong>
              <span>Atendimento direto com o criador</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FILHOTES DISPONÍVEIS (COM PARENTESCO PAI × MÃE) */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Catálogo Atualizado</span>
              <h2 className="section-title">Filhotes Disponíveis</h2>
              <p className="section-subtitle">
                Cada filhote conta com página individual, idade automática, parentesco documentado (Pai × Mãe) e
                opção direta de pré-reserva.
              </p>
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
                Garanta prioridade na escolha das próximas ninhadas fazendo sua pré-reserva ou falando direto no
                WhatsApp da {settings.brand_name}.
              </p>
              <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/reserva" className="btn btn-primary btn-sm">
                  <CalendarCheck size={15} aria-hidden="true" />
                  Entrar na Fila de Reserva
                </Link>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
                  <MessageCircle size={15} aria-hidden="true" />
                  Consultar no WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. NOSSO PLANTEL — PADREADORES E MATRIZES */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">
                <Crown size={14} aria-hidden="true" />
                Os Pais da Nossa Genética
              </span>
              <h2 className="section-title">Nosso Plantel</h2>
              <p className="section-subtitle">
                Conheça os Padreadores (machos) e Matrizes (fêmeas) que dão origem aos filhotes da{' '}
                {settings.brand_name}.
              </p>
            </div>
            <Link to="/plantel" className="btn btn-primary btn-sm">
              Ver plantel completo <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="filter-pills" style={{ marginBottom: '1.5rem' }} role="tablist" aria-label="Filtrar plantel na página inicial">
            <button
              type="button"
              role="tab"
              aria-selected={plantelTab === 'todos'}
              className={`filter-pill ${plantelTab === 'todos' ? 'active' : ''}`}
              onClick={() => setPlantelTab('todos')}
            >
              Todos ({plantel.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={plantelTab === 'macho'}
              className={`filter-pill ${plantelTab === 'macho' ? 'active' : ''}`}
              onClick={() => setPlantelTab('macho')}
            >
              Padreadores • Machos ({plantel.filter((d) => d.sex === 'macho').length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={plantelTab === 'femea'}
              className={`filter-pill ${plantelTab === 'femea' ? 'active' : ''}`}
              onClick={() => setPlantelTab('femea')}
            >
              Matrizes • Fêmeas ({plantel.filter((d) => d.sex === 'femea').length})
            </button>
          </div>

          {loading ? (
            <p className="text-muted">Carregando plantel…</p>
          ) : visiblePlantel.length > 0 ? (
            <div className="grid-cards">
              {visiblePlantel.map((animal) => (
                <AnimalCard key={animal.id} animal={animal} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Plantel em atualização</h3>
              <p>Em breve nossos Padreadores e Matrizes estarão disponíveis para visualização nesta seção.</p>
            </div>
          )}
        </div>
      </section>

      {/* 5. CRUZAMENTOS & NINHADAS */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Cruzamentos Planejados</span>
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
                  <div className="card__body form-stack" style={{ gap: '0.7rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge--blue">{LABELS.litterStatus[litter.status]}</span>
                      {litter.birth_date && (
                        <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                          {formatDatePtBr(litter.birth_date)}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display" style={{ margin: 0, fontSize: '1.35rem' }}>
                      <Link to={`/ninhadas/${litter.slug}`}>{litter.name}</Link>
                    </h3>
                    <ParentagePair
                      sire={litter.sire}
                      dam={litter.dam}
                      sireName={litter.sire_name}
                      damName={litter.dam_name}
                      variant="compact"
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                      <Link to={`/ninhadas/${litter.slug}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                        Ver filhotes ({litter.puppies?.length ?? 0})
                      </Link>
                      <Link to={`/reserva?ninhada=${litter.id}`} className="btn btn-primary btn-sm">
                        Reservar
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Nenhuma ninhada publicada no momento</h3>
              <p>Acompanhe nossas novidades pelo Instagram {settings.instagram_handle} ou faça sua pré-reserva.</p>
            </div>
          )}
        </div>
      </section>

      {/* 6. BANNER EXCLUSIVO DE RESERVA DE FILHOTE */}
      <section className="section">
        <div className="container">
          <div className="reserve-cta-banner">
            <div>
              <span className="eyebrow">
                <CalendarCheck size={14} aria-hidden="true" />
                Fila Prioritária &amp; Reservas
              </span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Quer garantir seu Pit Monster?
              </h2>
              <p className="text-muted" style={{ margin: '0.55rem 0 0', maxWidth: '600px' }}>
                Registre sua pré-reserva oficial online com escolha de filhote, ninhada ou preferência de sexo e
                pelagem. Receba protocolo imediato e atendimento personalizado direto pelo WhatsApp.
              </p>
            </div>
            <div className="reserve-cta-banner__actions">
              <Link to="/reserva" className="btn btn-primary">
                <CalendarCheck size={17} aria-hidden="true" />
                Fazer Pré-Reserva Agora
              </Link>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <MessageCircle size={17} aria-hidden="true" />
                Tirar Dúvidas
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. APRESENTAÇÃO DO CANIL */}
      <section className="section section--alt">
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
                <Award size={26} style={{ color: '#00c2ff' }} aria-hidden="true" />
                <h3 className="font-heading" style={{ marginTop: '0.85rem' }}>Seleção e Estrutura</h3>
                <p className="text-muted" style={{ marginBottom: 0 }}>
                  Trabalho voltado à tipicidade, estrutura musculosa, temperamento equilibrado e acompanhamento
                  documentado de cada exemplar Pit Monster.
                </p>
              </div>
            </div>
            <div className="card">
              <div className="card__body">
                <ShieldCheck size={26} style={{ color: '#00c2ff' }} aria-hidden="true" />
                <h3 className="font-heading" style={{ marginTop: '0.85rem' }}>Transparência Real</h3>
                <p className="text-muted" style={{ marginBottom: 0 }}>
                  Informações de linhagem, pedigree, vacinação e acompanhamento veterinário são apresentadas
                  somente quando oficialmente confirmadas e documentadas.
                </p>
              </div>
            </div>
            <div className="card">
              <div className="card__body">
                <HeartHandshake size={26} style={{ color: '#00c2ff' }} aria-hidden="true" />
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

      {/* 8. GALERIA */}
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

      {/* 9. DEPOIMENTOS REAIS */}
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

      {/* 10. CTA CONTATO */}
      <section className="section">
        <div className="container">
          <div className="card cta-panel">
            <span className="eyebrow">Atendimento Direto</span>
            <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
              Pronto para conhecer a {settings.brand_name}?
            </h2>
            <p className="text-muted" style={{ maxWidth: '620px', margin: '0.75rem auto 1.6rem' }}>
              Tire dúvidas sobre filhotes disponíveis, plantel, ninhadas e reservas em {settings.location_label}.
            </p>
            <div className="cta-panel__actions">
              <Link to="/reserva" className="btn btn-primary">
                <CalendarCheck size={17} aria-hidden="true" />
                Solicitar Pré-Reserva
              </Link>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <MessageCircle size={17} aria-hidden="true" />
                Conversar no WhatsApp
              </a>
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
