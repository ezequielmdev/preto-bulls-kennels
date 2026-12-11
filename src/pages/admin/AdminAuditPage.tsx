import { useEffect, useState } from 'react';
import { useSeo } from '@/hooks/useSeo';
import { fetchAuditLogs } from '@/services/adminApi';
import type { AuditLog } from '@/types/domain';
import { formatDateTimePtBr } from '@/utils/format';

export function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filterEntity, setFilterEntity] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'Auditoria Administrativa Imutável', noIndex: true });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchAuditLogs(150);
        if (!cancelled) setLogs(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar auditoria.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = logs.filter((l) => filterEntity === 'todos' || l.entity_type === filterEntity);

  return (
    <div className="form-stack">
      <div>
        <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
          Auditoria Administrativa (Imutável)
        </h1>
        <p className="text-muted" style={{ margin: '0.25rem 0 0' }}>
          Registros protegidos por triggers no PostgreSQL contra edição ou exclusão. Senhas, tokens e dados
          sensíveis nunca são armazenados nestes logs.
        </p>
      </div>

      <div className="filter-pills">
        {['todos', 'animals', 'litters', 'puppy_reservations', 'gallery_items', 'testimonials', 'auth_session', 'admin_profiles', 'lgpd_requests'].map(
          (ent) => (
            <button
              key={ent}
              type="button"
              className={`filter-pill ${filterEntity === ent ? 'active' : ''}`}
              onClick={() => setFilterEntity(ent)}
            >
              {ent === 'todos' ? 'Todos os módulos' : ent}
            </button>
          ),
        )}
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <p className="text-muted">Carregando histórico de auditoria…</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Data / Hora</th>
                <th>Usuário</th>
                <th>Ação</th>
                <th>Módulo</th>
                <th>Resumo</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTimePtBr(log.created_at)}</td>
                  <td>
                    {log.actor_email ?? 'Sistema'}
                    {log.actor_role && (
                      <div className="text-muted" style={{ fontSize: '0.76rem' }}>{log.actor_role}</div>
                    )}
                  </td>
                  <td><code>{log.action}</code></td>
                  <td><code>{log.entity_type}</code></td>
                  <td>{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
