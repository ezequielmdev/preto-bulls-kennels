import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import {
  fetchPublishedAnimals,
  fetchPublishedLitters,
  submitReservationRequest,
} from '@/services/publicApi';
import type {
  Animal,
  Litter,
  PreferredSex,
  ReservationInterestType,
} from '@/types/domain';
import { LABELS } from '@/utils/format';
import { buildWhatsAppUrl } from '@/utils/security';
import { reservationFormSchema } from '@/utils/validation';

export function ReservationPage() {
  const { settings, isBackendConfigured } = useSite();
  const [searchParams] = useSearchParams();
  const initialAnimalId = searchParams.get('filhote') ?? '';
  const initialLitterId = searchParams.get('ninhada') ?? '';

  const [puppies, setPuppies] = useState<Animal[]>([]);
  const [litters, setLitters] = useState<Litter[]>([]);

  const [interestType, setInterestType] = useState<ReservationInterestType>(
    initialLitterId ? 'ninhada' : 'filhote',
  );
  const [animalId, setAnimalId] = useState(initialAnimalId);
  const [litterId, setLitterId] = useState(initialLitterId);
  const [preferredSex, setPreferredSex] = useState<PreferredSex>('indiferente');
  const [preferredColor, setPreferredColor] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [notes, setNotes] = useState('');
  const [lgpdAcknowledged, setLgpdAcknowledged] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [protocolCode, setProtocolCode] = useState<string | null>(null);
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState('');

  useSeo({
    title: 'Reserva de Filhote Pit Monster',
    description: `Solicite sua pré-reserva oficial de filhote Pit Monster ou entre na lista de espera das próximas ninhadas da ${settings.brand_name}.`,
  });

  useEffect(() => {
    if (!isBackendConfigured) return;
    let cancelled = false;
    async function loadOptions() {
      try {
        const [pupRows, litRows] = await Promise.all([
          fetchPublishedAnimals({ category: 'filhote' }),
          fetchPublishedLitters(),
        ]);
        if (!cancelled) {
          setPuppies(pupRows.filter((p) => p.availability === 'disponivel'));
          setLitters(litRows.filter((l) => l.status !== 'encerrada'));
        }
      } catch {
        // noop
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [isBackendConfigured]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setProtocolCode(null);

    const parsed = reservationFormSchema.safeParse({
      customerName,
      customerWhatsapp,
      customerEmail: customerEmail || undefined,
      customerCity,
      interestType,
      animalId: interestType === 'filhote' ? animalId || undefined : undefined,
      litterId: interestType === 'ninhada' ? litterId || undefined : undefined,
      preferredSex,
      preferredColor: preferredColor || undefined,
      notes: notes || undefined,
      lgpdAcknowledged,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique os campos obrigatórios da pré-reserva.');
      return;
    }

    const chosenPuppy = puppies.find((p) => p.id === animalId);
    const chosenLitter = litters.find((l) => l.id === litterId);

    setSubmitting(true);
    try {
      const res = await submitReservationRequest({
        ...parsed.data,
        turnstileToken: turnstileToken || undefined,
        website,
      });

      const targetDesc =
        interestType === 'filhote' && chosenPuppy
          ? `Filhote ${chosenPuppy.name}`
          : interestType === 'ninhada' && chosenLitter
            ? `Ninhada ${chosenLitter.name}`
            : LABELS.reservationInterest[interestType];

      setLastSubmittedSummary(
        `Olá! Acabei de registrar a pré-reserva ${res.protocolCode} pelo site da ${settings.brand_name} (${targetDesc}, preferência: ${LABELS.preferredSex[preferredSex]}, cidade: ${customerCity}).`,
      );
      setProtocolCode(res.protocolCode);
      setCustomerName('');
      setCustomerWhatsapp('');
      setCustomerEmail('');
      setCustomerCity('');
      setPreferredColor('');
      setNotes('');
      setLgpdAcknowledged(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar pré-reserva.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <CalendarCheck size={14} aria-hidden="true" />
              Pré-Reserva Oficial
            </span>
            <h1 className="section-title text-metallic">Reserve seu Pit Monster</h1>
            <p className="section-subtitle">
              Preencha os dados abaixo para registrar sua solicitação de reserva de um filhote disponível, de uma
              ninhada em andamento ou entrar na fila prioritária das próximas ninhadas.
            </p>
          </div>
        </div>

        {/* 3 Etapas da Reserva */}
        <div className="reservation-steps" style={{ marginBottom: '2rem' }}>
          <div className="reservation-step">
            <span className="reservation-step__num">01</span>
            <div>
              <strong>Registro da Pré-Reserva</strong>
              <p className="text-muted">Você escolhe o filhote, ninhada ou preferência e recebe seu protocolo imediato.</p>
            </div>
          </div>
          <div className="reservation-step">
            <span className="reservation-step__num">02</span>
            <div>
              <strong>Atendimento Direto no WhatsApp</strong>
              <p className="text-muted">Nossa equipe entra em contato com fotos, vídeos, valores, condições e entrega.</p>
            </div>
          </div>
          <div className="reservation-step">
            <span className="reservation-step__num">03</span>
            <div>
              <strong>Confirmação e Acompanhamento</strong>
              <p className="text-muted">Após formalização com o canil, você acompanha o desenvolvimento até a entrega.</p>
            </div>
          </div>
        </div>

        {protocolCode && (
          <div className="card" style={{ marginBottom: '2rem', borderColor: 'rgba(16, 185, 129, 0.55)' }}>
            <div className="card__body form-stack" style={{ alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#6ee7b7' }}>
                <CheckCircle2 size={24} aria-hidden="true" />
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.2rem' }}>
                  Pré-Reserva Registrada com Sucesso!
                </h2>
              </div>
              <p style={{ margin: 0 }}>
                Seu protocolo oficial é: <strong style={{ color: '#67e8ff', fontSize: '1.1rem' }}>{protocolCode}</strong>.
                Sua solicitação já caiu no painel administrativo da {settings.brand_name}.
              </p>
              <a
                href={buildWhatsAppUrl(lastSubmittedSummary, settings.whatsapp_number)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <MessageCircle size={17} aria-hidden="true" />
                Agilizar confirmação no WhatsApp com protocolo
              </a>
            </div>
          </div>
        )}

        <div className="reservation-layout">
          <div className="card">
            <div className="card__body">
              <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                Formulário de Pré-Reserva
              </h2>

              <form onSubmit={handleSubmit} className="form-stack" noValidate>
                {/* Honeypot anti-spam */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="res-website">Não preencha</label>
                  <input
                    id="res-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {/* Tipo de interesse */}
                <div className="field">
                  <label>O que você deseja reservar? *</label>
                  <div className="filter-pills" role="radiogroup" aria-label="Tipo de reserva">
                    {(
                      [
                        ['filhote', 'Filhote Disponível'],
                        ['ninhada', 'Ninhada / Cruzamento'],
                        ['lista_espera', 'Próxima Ninhada (Fila)'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={`filter-pill ${interestType === value ? 'active' : ''}`}
                        onClick={() => setInterestType(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {interestType === 'filhote' && (
                  <div className="field">
                    <label htmlFor="res-puppy">Selecione o filhote (opcional)</label>
                    <select id="res-puppy" value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
                      <option value="">Quero indicação dos filhotes disponíveis</option>
                      {puppies.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({LABELS.sex[p.sex]}
                          {p.sire?.name || p.dam?.name
                            ? ` — ${p.sire?.name ?? '?'} × ${p.dam?.name ?? '?'}`
                            : ''}
                          )
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {interestType === 'ninhada' && (
                  <div className="field">
                    <label htmlFor="res-litter">Selecione a ninhada / cruzamento (opcional)</label>
                    <select id="res-litter" value={litterId} onChange={(e) => setLitterId(e.target.value)}>
                      <option value="">Quero consultar todas as ninhadas ativas</option>
                      {litters.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                          {l.sire_name || l.dam_name ? ` (${l.sire_name ?? ''} × ${l.dam_name ?? ''})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="res-sex">Preferência de sexo *</label>
                    <select
                      id="res-sex"
                      value={preferredSex}
                      onChange={(e) => setPreferredSex(e.target.value as PreferredSex)}
                    >
                      <option value="indiferente">Indiferente (Macho ou Fêmea)</option>
                      <option value="macho">Macho</option>
                      <option value="femea">Fêmea</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="res-color">Preferência de pelagem / cor (opcional)</label>
                    <input
                      id="res-color"
                      type="text"
                      maxLength={80}
                      value={preferredColor}
                      onChange={(e) => setPreferredColor(e.target.value)}
                      placeholder="Ex: Blue Nose, Black, Merle, Lilac…"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-name">Nome completo *</label>
                    <input
                      id="res-name"
                      type="text"
                      required
                      maxLength={120}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Seu nome"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-wa">WhatsApp com DDD *</label>
                    <input
                      id="res-wa"
                      type="text"
                      required
                      maxLength={40}
                      value={customerWhatsapp}
                      onChange={(e) => setCustomerWhatsapp(e.target.value)}
                      placeholder="(51) 99999-9999"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-city">Cidade e Estado *</label>
                    <input
                      id="res-city"
                      type="text"
                      required
                      maxLength={120}
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      placeholder="Ex: Porto Alegre – RS"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-email">E-mail (opcional)</label>
                    <input
                      id="res-email"
                      type="email"
                      maxLength={254}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="seu@email.com"
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="res-notes">Observações adicionais (opcional)</label>
                  <textarea
                    id="res-notes"
                    maxLength={1500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Conte se busca cão para companhia/família ou exposição/estrutura, ou tire alguma dúvida…"
                  />
                </div>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={lgpdAcknowledged}
                    onChange={(e) => setLgpdAcknowledged(e.target.checked)}
                  />
                  <span>
                    Estou ciente de que meus dados serão utilizados exclusivamente para atendimento desta
                    pré-reserva, conforme a{' '}
                    <Link to="/politica-de-privacidade" style={{ color: '#67e8ff', textDecoration: 'underline' }}>
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>

                <TurnstileWidget onVerify={setTurnstileToken} />

                {error && (
                  <div className="alert alert--error" role="alert">
                    {error}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={15} aria-hidden="true" />
                  {submitting ? 'Registrando pré-reserva…' : 'Enviar solicitação de pré-reserva'}
                </button>
              </form>
            </div>
          </div>

          {/* Lateral informativa */}
          <aside className="form-stack">
            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ClipboardCheck size={18} style={{ color: '#00c2ff' }} aria-hidden="true" />
                  Informações Importantes
                </h2>
                <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.6rem', fontSize: '0.9rem', color: '#cbd5e1' }}>
                  <li>O envio deste formulário gera uma <strong>pré-reserva sem cobrança online</strong>.</li>
                  <li>A ordem de prioridade na escolha, valores, condições de sinal e logística de retirada ou envio são formalizados diretamente com a {settings.brand_name}.</li>
                  <li>Não solicitamos CPF, dados bancários nem documentos pessoais neste formulário.</li>
                </ul>
              </div>
            </div>

            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Sparkles size={18} style={{ color: '#00c2ff' }} aria-hidden="true" />
                  Quer conhecer os pais primeiro?
                </h2>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  Explore nossos Padreadores e Matrizes Pit Monster no Plantel oficial ou veja as ninhadas em
                  andamento.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <Link to="/plantel" className="btn btn-secondary btn-sm">
                    Conhecer Nosso Plantel
                  </Link>
                  <Link to="/filhotes" className="btn btn-secondary btn-sm">
                    Ver Filhotes Disponíveis
                  </Link>
                </div>
              </div>
            </div>

            <div className="alert alert--info" style={{ fontSize: '0.84rem' }}>
              <ShieldCheck size={15} style={{ display: 'inline', marginRight: '0.4rem' }} aria-hidden="true" />
              Sua pré-reserva é gravada com segurança em banco criptografado com acesso restrito aos gestores da{' '}
              {settings.brand_name}.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
