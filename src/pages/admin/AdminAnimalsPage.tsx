import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Edit, Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useSeo } from '@/hooks/useSeo';
import { deleteAnimal, fetchAdminAnimals, updateAnimalQuickStatus } from '@/services/adminApi';
import type { Animal, AnimalAvailability } from '@/types/domain';
import { calculateAgeLabel, LABELS } from '@/utils/format';

export function AdminAnimalsPage() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<'todos' | 'filhote' | 'plantel' | 'adulto'>('todos');
  const [targetDelete, setTargetDelete] = useState<Animal | null>(null);
  const [deleting, setDeleting] = useState(false);

  useSeo({ title: 'Gerenciar Animais', noIndex: true });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminAnimals();
      setAnimals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar animais.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleStatusChange(id: string, availability: AnimalAvailability) {
    try {
      await updateAnimalQuickStatus(id, { availability });
      setAnimals((prev) => prev.map((a) => (a.id === id ? { ...a, availability } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar disponibilidade.');
    }
  }

  async function handleTogglePublish(animal: Animal) {
    try {
      const next = !animal.is_published;
      await updateAnimalQuickStatus(animal.id, { is_published: next });
      setAnimals((prev) => prev.map((a) => (a.id === animal.id ? { ...a, is_published: next } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar publicação.');
    }
  }

  async function handleToggleFeatured(animal: Animal) {
    try {
      const next = !animal.is_featured;
      await updateAnimalQuickStatus(animal.id, { is_featured: next });
      setAnimals((prev) => prev.map((a) => (a.id === animal.id ? { ...a, is_featured: next } : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar destaque.');
    }
  }

  async function confirmDelete() {
    if (!targetDelete) return;
    setDeleting(true);
    try {
      await deleteAnimal(targetDelete);
      setAnimals((prev) => prev.filter((a) => a.id !== targetDelete.id));
      setTargetDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir animal.');
    } finally {
      setDeleting(false);
    }
  }

  const visible = animals.filter((a) => {
    if (filterCat === 'todos') return true;
    if (filterCat === 'plantel') return a.category === 'adulto' && Boolean(a.is_plantel);
    return a.category === filterCat;
  });

  const animalNameById = new Map(animals.map((a) => [a.id, a.name]));

  return (
    <div className="form-stack">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
            Animais Cadastrados
          </h1>
          <p className="text-muted" style={{ margin: '0.2rem 0 0' }}>
            Publique, edite, reserve, marque como vendido ou remova anúncios sem mexer no código.
          </p>
        </div>
        <Link to="/admin/animais/novo" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          CADASTRAR NOVO ANIMAL
        </Link>
      </div>

      <div className="filter-pills">
        {(['todos', 'filhote', 'plantel', 'adulto'] as const).map((c) => (
          <button
            key={c}
            type="button"
            className={`filter-pill ${filterCat === c ? 'active' : ''}`}
            onClick={() => setFilterCat(c)}
          >
            {c === 'todos'
              ? `Todos (${animals.length})`
              : c === 'filhote'
                ? `Filhotes (${animals.filter((a) => a.category === 'filhote').length})`
                : c === 'plantel'
                  ? `Plantel / Pais (${animals.filter((a) => a.category === 'adulto' && a.is_plantel).length})`
                  : `Adultos (${animals.filter((a) => a.category === 'adulto').length})`}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <p className="text-muted">Carregando registros…</p>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <h2>Nenhum animal cadastrado</h2>
          <p>Clique em "+ CADASTRAR NOVO ANIMAL" para publicar seu primeiro exemplar.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Categoria / Sexo</th>
                <th>Idade</th>
                <th>Disponibilidade</th>
                <th>Publicação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((animal) => {
                const thumb = animal.media?.find((m) => m.is_primary) ?? animal.media?.[0];
                const sireLabel =
                  (animal.sire_animal_id ? animalNameById.get(animal.sire_animal_id) : null) || animal.sire_name;
                const damLabel =
                  (animal.dam_animal_id ? animalNameById.get(animal.dam_animal_id) : null) || animal.dam_name;
                return (
                  <tr key={animal.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {thumb && thumb.media_type === 'image' ? (
                          <img
                            src={thumb.public_url}
                            alt={animal.name}
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6 }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 6,
                              background: '#0b0c0e',
                              border: '1px solid rgba(255,255,255,0.14)',
                            }}
                          />
                        )}
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <strong>{animal.name}</strong>
                            {animal.is_plantel && animal.category === 'adulto' && (
                              <span className="badge badge--blue" style={{ padding: '0.15rem 0.45rem', fontSize: '0.62rem' }}>
                                <Crown size={10} aria-hidden="true" />
                                {animal.sex === 'macho' ? 'Padreador' : 'Matriz'}
                              </span>
                            )}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                            /animais/{animal.slug}
                            {(sireLabel || damLabel) && (
                              <span> • Pais: {sireLabel ?? '?'} × {damLabel ?? '?'}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {LABELS.category[animal.category]} • {LABELS.sex[animal.sex]}
                    </td>
                    <td>{calculateAgeLabel(animal.birth_date)}</td>
                    <td>
                      <select
                        aria-label={`Disponibilidade de ${animal.name}`}
                        value={animal.availability}
                        onChange={(e) => void handleStatusChange(animal.id, e.target.value as AnimalAvailability)}
                        style={{
                          background: '#0b0c0e',
                          border: '1px solid rgba(255,255,255,0.18)',
                          borderRadius: 6,
                          padding: '0.35rem 0.55rem',
                        }}
                      >
                        <option value="disponivel">Disponível</option>
                        <option value="reservado">Reservado</option>
                        <option value="vendido">Vendido</option>
                        <option value="indisponivel">Indisponível</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${animal.is_published ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => void handleTogglePublish(animal)}
                          title={animal.is_published ? 'Despublicar' : 'Publicar'}
                        >
                          {animal.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                          {animal.is_published ? 'Publicado' : 'Rascunho'}
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${animal.is_featured ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => void handleToggleFeatured(animal)}
                          title="Destacar na página inicial"
                          aria-label={`Alternar destaque de ${animal.name}`}
                        >
                          <Star size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <Link to={`/admin/animais/${animal.id}`} className="btn btn-secondary btn-sm">
                          <Edit size={13} /> Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setTargetDelete(animal)}
                          aria-label={`Excluir ${animal.name}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetDelete)}
        title="Excluir animal permanentemente?"
        description={`Tem certeza que deseja excluir "${targetDelete?.name}" e todas as fotografias associadas no armazenamento em nuvem? Esta ação será registrada na auditoria e não pode ser desfeita.`}
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
