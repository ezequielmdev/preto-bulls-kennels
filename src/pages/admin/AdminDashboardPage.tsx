import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, Plus, ShieldCheck } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { fetchDashboardMetrics, type DashboardMetrics } from '@/services/adminApi';
import { formatDateTimePtBr } from '@/utils/format';

export function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo({ title: 'Dashboard Administrativo', noIndex: true });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchDashboardMetrics();
        if (!cancelled) setMetrics(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar dashboard.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="form-stack">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 className="font-heading" style={{ margin: 0, fontSize: '1.6rem' }}>
            Dashboard Administrativo
          </h1>
          <p className="text-muted" style={{ margin: '0.25rem 0 0' }}>
            Visão geral do plantel, publicações, privacidade LGPD e auditoria.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <Link to="/admin/reservas" className="btn btn-secondary">
            <CalendarCheck size={16} aria-hidden="true" />
            VER RESERVAS
          </Link>
          <Link to="/admin/animais/novo" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" />
            CADASTRAR NOVO ANIMAL
          </Link>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {loading && <p className="text-muted">Carregando indicadores…</p>}

      {metrics && (
        <>
          <div className="stat-grid">
            <Link to="/admin/reservas" className="stat-card" style={{ display: 'block', borderColor: 'rgba(245, 184, 50, 0.55)' }}>
              <div className="stat-card__label">Reservas Pendentes</div>
              <div className="stat-card__value" style={{ color: 'var(--accent-gold-bright)' }}>
                {metrics.pendingReservations}
              </div>
            </Link>
            <Link to="/admin/animais" className="stat-card" style={{ display: 'block' }}>
              <div className="stat-card__label">Total de Animais</div>
              <div className="stat-card__value">{metrics.totalAnimals}</div>
            </Link>
            <div className="stat-card">
              <div className="stat-card__label">Filhotes Disponíveis</div>
              <div className="stat-card__value" style={{ color: '#6ee7b7' }}>
                {metrics.availablePuppies}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Plantel (Pais)</div>
              <div className="stat-card__value" style={{ color: 'var(--accent-gold-soft)' }}>
                {metrics.plantelCount}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Adultos Disponíveis</div>
              <div className="stat-card__value">{metrics.availableAdults}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Reservados</div>
              <div className="stat-card__value" style={{ color: '#fcd34d' }}>
                {metrics.reserved}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Vendidos</div>
              <div className="stat-card__value">{metrics.sold}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Anúncios Publicados</div>
              <div className="stat-card__value">{metrics.publishedListings}</div>
            </div>
            <Link to="/admin/lgpd" className="stat-card" style={{ display: 'block' }}>
              <div className="stat-card__label">Contatos Novos</div>
              <div className="stat-card__value">{metrics.unreadContacts}</div>
            </Link>
            <Link to="/admin/lgpd" className="stat-card" style={{ display: 'block' }}>
              <div className="stat-card__label">Solicitações LGPD</div>
              <div className="stat-card__value">{metrics.pendingLgpdRequests}</div>
            </Link>
          </div>

          {metrics.unresolvedAlerts > 0 && (
            <div className="alert alert--warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={18} aria-hidden="true" />
                Há <strong>{metrics.unresolvedAlerts}</strong> alerta(s) de segurança pendente(s) de revisão.
              </span>
              <Link to="/admin/seguranca" className="btn btn-secondary btn-sm">
                Revisar em Segurança
              </Link>
            </div>
          )}

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card">
              <div className="card__body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                    Atividades Administrativas Recentes
                  </h2>
                  <Link to="/admin/auditoria" style={{ color: 'var(--accent-gold-bright)', fontSize: '0.84rem' }}>
                    Ver auditoria completa
                  </Link>
                </div>

                {metrics.recentLogs.length === 0 ? (
                  <p className="text-muted">Nenhum registro de auditoria ainda.</p>
                ) : (
                  <div className="form-stack" style={{ gap: '0.65rem' }}>
                    {metrics.recentLogs.map((log) => (
                      <div key={log.id} className="alert" style={{ padding: '0.7rem 0.9rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong>{log.action}</strong>
                          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {formatDateTimePtBr(log.created_at)}
                          </span>
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                          {log.summary} {log.actor_email ? `• ${log.actor_email}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card__body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                    Monitoramento de Segurança
                  </h2>
                  <Link to="/admin/seguranca" style={{ color: 'var(--accent-gold-bright)', fontSize: '0.84rem' }}>
                    Abrir segurança
                  </Link>
                </div>

                {metrics.recentAlerts.length === 0 ? (
                  <div className="alert alert--success" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={18} aria-hidden="true" />
                    Nenhum evento suspeito registrado recentemente.
                  </div>
                ) : (
                  <div className="form-stack" style={{ gap: '0.65rem' }}>
                    {metrics.recentAlerts.map((ev) => (
                      <div
                        key={ev.id}
                        className={`alert ${ev.severity === 'high' || ev.severity === 'critical' ? 'alert--error' : 'alert--warning'}`}
                        style={{ padding: '0.7rem 0.9rem' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <strong>{ev.event_type}</strong>
                          <span style={{ fontSize: '0.76rem' }}>{formatDateTimePtBr(ev.created_at)}</span>
                        </div>
                        <div style={{ fontSize: '0.82rem' }}>
                          Origem: {ev.source} • Status: {ev.resolved ? 'Resolvido' : 'Pendente'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
