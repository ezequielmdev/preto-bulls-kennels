import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Crown, MessageCircle } from 'lucide-react';
import { AnimalCard } from '@/components/common/AnimalCard';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedAnimals } from '@/services/publicApi';
import type { Animal } from '@/types/domain';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function PlantelPage() {
  const { settings, isBackendConfigured } = useSite();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [tab, setTab] = useState<'todos' | 'macho' | 'femea'>('todos');
  const [loading, setLoading] = useState(isBackendConfigured);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: 'Nosso Plantel — Padreadores e Matrizes Pit Monster',
    description: `Conheça os Padreadores (machos) e Matrizes (fêmeas) que formam a genética oficial da ${settings.brand_name} em ${settings.location_label}.`,
  });

  useEffect(() => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchPublishedAnimals({ plantelOnly: true });
        if (!cancelled) setAnimals(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar plantel.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [isBackendConfigured]);

  const sires = animals.filter((a) => a.sex === 'macho');
  const dams = animals.filter((a) => a.sex === 'femea');
  const waUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Crown size={14} aria-hidden="true" />
              Base Genética Oficial
            </span>
            <h1 className="section-title text-metallic">Nosso Plantel</h1>
            <p className="section-subtitle">
              Conheça os Padreadores (machos) e Matrizes (fêmeas) Pit Monster responsáveis pela estrutura,
              tipicidade e temperamento dos filhotes da {settings.brand_name}.
            </p>
          </div>
          <Link to="/reserva" className="btn btn-primary btn-sm">
            <CalendarCheck size={15} aria-hidden="true" />
            Reservar Filhote
          </Link>
        </div>

        <div className="filter-bar">
          <div className="filter-pills" role="tablist" aria-label="Filtrar plantel">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'todos'}
              className={`filter-pill ${tab === 'todos' ? 'active' : ''}`}
              onClick={() => setTab('todos')}
            >
              Todo o Plantel ({animals.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'macho'}
              className={`filter-pill ${tab === 'macho' ? 'active' : ''}`}
              onClick={() => setTab('macho')}
            >
              Padreadores • Machos ({sires.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'femea'}
              className={`filter-pill ${tab === 'femea' ? 'active' : ''}`}
              onClick={() => setTab('femea')}
            >
              Matrizes • Fêmeas ({dams.length})
            </button>
          </div>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {loading ? (
          <p className="text-muted">Carregando exemplares do plantel…</p>
        ) : animals.length === 0 ? (
          <div className="empty-state">
            <h2>Plantel em atualização</h2>
            <p>
              Em breve nossos Padreadores e Matrizes estarão publicados aqui com fotos, linhagem e vínculo direto
              com seus filhotes.
            </p>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <MessageCircle size={15} aria-hidden="true" />
              Falar com o canil no WhatsApp
            </a>
          </div>
        ) : (
          <div className="form-stack" style={{ gap: '3rem' }}>
            {(tab === 'todos' || tab === 'macho') && (
              <div>
                <div className="plantel-group-head">
                  <span className="eyebrow">Machos Reprodutores</span>
                  <h2 className="section-title" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
                    Padreadores ({sires.length})
                  </h2>
                </div>
                {sires.length > 0 ? (
                  <div className="grid-cards">
                    {sires.map((dog) => (
                      <AnimalCard key={dog.id} animal={dog} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p style={{ margin: 0 }}>Nenhum padreador publicado nesta visualização.</p>
                  </div>
                )}
              </div>
            )}

            {(tab === 'todos' || tab === 'femea') && (
              <div>
                <div className="plantel-group-head">
                  <span className="eyebrow">Fêmeas Reprodutoras</span>
                  <h2 className="section-title" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
                    Matrizes ({dams.length})
                  </h2>
                </div>
                {dams.length > 0 ? (
                  <div className="grid-cards">
                    {dams.map((dog) => (
                      <AnimalCard key={dog.id} animal={dog} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p style={{ margin: 0 }}>Nenhuma matriz publicada nesta visualização.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
