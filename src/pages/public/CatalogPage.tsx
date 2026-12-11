import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Search } from 'lucide-react';
import { AnimalCard } from '@/components/common/AnimalCard';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { fetchPublishedAnimals } from '@/services/publicApi';
import type { Animal, AnimalAvailability, AnimalCategory, AnimalSex } from '@/types/domain';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function CatalogPage({ category }: { category: AnimalCategory }) {
  const { settings, isBackendConfigured } = useSite();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(isBackendConfigured);
  const [error, setError] = useState<string | null>(null);

  const [sexFilter, setSexFilter] = useState<'todos' | AnimalSex>('todos');
  const [availFilter, setAvailFilter] = useState<'todos' | AnimalAvailability>('todos');
  const [search, setSearch] = useState('');

  const isPuppies = category === 'filhote';
  const title = isPuppies ? 'Filhotes Pit Monster' : 'Cães Adultos Pit Monster';
  const subtitle = isPuppies
    ? 'Filhotes publicados diretamente do nosso banco de dados, com idade calculada automaticamente e disponibilidade atualizada.'
    : 'Exemplares adultos do plantel e cães adultos publicados pela PRETO BULLS KENNELS.';

  useSeo({
    title,
    description: `${title} — ${settings.brand_name} em ${settings.location_label}.`,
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
        const data = await fetchPublishedAnimals({ category });
        if (!cancelled) setAnimals(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar catálogo.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [category, isBackendConfigured]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return animals.filter((a) => {
      if (sexFilter !== 'todos' && a.sex !== sexFilter) return false;
      if (availFilter !== 'todos' && a.availability !== availFilter) return false;
      if (q && !`${a.name} ${a.description} ${a.lineage_info ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [animals, sexFilter, availFilter, search]);

  const waUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">{isPuppies ? 'Catálogo de Filhotes' : 'Catálogo de Adultos'}</span>
            <h1 className="section-title text-metallic">{title}</h1>
            <p className="section-subtitle">{subtitle}</p>
          </div>
        </div>

        <div className="filter-bar" role="region" aria-label="Filtros do catálogo">
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <label htmlFor="catalog-search" className="sr-only">
              Buscar por nome ou linhagem
            </label>
            <Search
              size={16}
              style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              placeholder="Buscar por nome ou linhagem…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: '#080c14',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                borderRadius: '6px',
                padding: '0.62rem 0.9rem 0.62rem 2.3rem',
              }}
            />
          </div>

          <div className="filter-pills" role="group" aria-label="Filtrar por sexo">
            {(['todos', 'macho', 'femea'] as const).map((sex) => (
              <button
                key={sex}
                type="button"
                className={`filter-pill ${sexFilter === sex ? 'active' : ''}`}
                onClick={() => setSexFilter(sex)}
              >
                {sex === 'todos' ? 'Todos os sexos' : sex === 'macho' ? 'Machos' : 'Fêmeas'}
              </button>
            ))}
          </div>

          <div className="filter-pills" role="group" aria-label="Filtrar por disponibilidade">
            {(['todos', 'disponivel', 'reservado', 'vendido'] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${availFilter === status ? 'active' : ''}`}
                onClick={() => setAvailFilter(status)}
              >
                {status === 'todos'
                  ? 'Todos'
                  : status === 'disponivel'
                    ? 'Disponíveis'
                    : status === 'reservado'
                      ? 'Reservados'
                      : 'Vendidos'}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {loading ? (
          <p className="text-muted">Carregando catálogo…</p>
        ) : filtered.length > 0 ? (
          <div className="grid-cards">
            {filtered.map((animal) => (
              <AnimalCard key={animal.id} animal={animal} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Nenhum exemplar encontrado</h3>
            <p>
              {animals.length === 0
                ? 'Ainda não há exemplares publicados nesta categoria. Consulte o canil diretamente pelo WhatsApp.'
                : 'Nenhum exemplar corresponde aos filtros aplicados.'}
            </p>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
              <MessageCircle size={15} aria-hidden="true" />
              Consultar no WhatsApp
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
