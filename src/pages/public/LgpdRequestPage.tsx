import { useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { useSeo } from '@/hooks/useSeo';
import { submitLgpdRequest } from '@/services/publicApi';
import type { LgpdRequestType } from '@/types/domain';
import { LABELS } from '@/utils/format';
import { lgpdRequestFormSchema } from '@/utils/validation';

export function LgpdRequestPage() {
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [requestType, setRequestType] = useState<LgpdRequestType>('acesso_dados');
  const [details, setDetails] = useState('');
  const [company, setCompany] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [protocol, setProtocol] = useState<string | null>(null);

  useSeo({
    title: 'Canal de Direitos do Titular (LGPD)',
    description: 'Solicite acesso, correção, anonimização, eliminação ou revogação de consentimento nos termos da LGPD.',
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setProtocol(null);

    const parsed = lgpdRequestFormSchema.safeParse({
      requesterName,
      requesterEmail,
      requestType,
      details,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique os campos preenchidos.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitLgpdRequest({
        ...parsed.data,
        turnstileToken: turnstileToken || undefined,
        company,
      });
      setProtocol(res.protocolCode);
      setRequesterName('');
      setRequesterEmail('');
      setDetails('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar solicitação.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: '760px' }}>
        <span className="eyebrow">Art. 18 — Lei nº 13.709/2018</span>
        <h1 className="section-title text-metallic">Direitos do Titular de Dados</h1>
        <p className="section-subtitle" style={{ marginBottom: '1.75rem' }}>
          Utilize este canal para exercer seus direitos previstos na LGPD. Para sua segurança, poderemos confirmar
          sua identidade antes de fornecer ou alterar dados pessoais.
        </p>

        {protocol && (
          <div className="alert alert--success" role="status" style={{ marginBottom: '1.5rem' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <ShieldCheck size={18} aria-hidden="true" />
              Solicitação registrada com sucesso!
            </strong>
            <p style={{ margin: '0.45rem 0 0' }}>
              Seu protocolo de acompanhamento é: <strong>{protocol}</strong>. Guarde este código.
            </p>
          </div>
        )}

        <div className="card">
          <div className="card__body">
            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="lgpd-company">Não preencher</label>
                <input
                  id="lgpd-company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="lgpd-name">Nome completo do titular *</label>
                <input
                  id="lgpd-name"
                  type="text"
                  required
                  maxLength={120}
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="lgpd-email">E-mail para resposta *</label>
                <input
                  id="lgpd-email"
                  type="email"
                  required
                  maxLength={254}
                  value={requesterEmail}
                  onChange={(e) => setRequesterEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="lgpd-type">Tipo de solicitação *</label>
                <select
                  id="lgpd-type"
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as LgpdRequestType)}
                >
                  {(Object.keys(LABELS.lgpdRequestType) as LgpdRequestType[]).map((key) => (
                    <option key={key} value={key}>
                      {LABELS.lgpdRequestType[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="lgpd-details">Detalhes da solicitação *</label>
                <textarea
                  id="lgpd-details"
                  required
                  maxLength={2000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Descreva sua solicitação e informe referências úteis (ex: data aproximada do contato) sem enviar documentos sensíveis desnecessários."
                />
              </div>

              <TurnstileWidget onVerify={setTurnstileToken} />

              {error && (
                <div className="alert alert--error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Registrando solicitação…' : 'Registrar solicitação LGPD'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
