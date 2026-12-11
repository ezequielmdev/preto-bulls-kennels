import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, MapPin, MessageCircle, Send } from 'lucide-react';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { submitContactMessage } from '@/services/publicApi';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';
import { contactFormSchema } from '@/utils/validation';

export function ContactPage() {
  const { settings } = useSite();
  const [senderName, setSenderName] = useState('');
  const [contactChannel, setContactChannel] = useState('');
  const [subject, setSubject] = useState('Interesse em filhotes / informações gerais');
  const [message, setMessage] = useState('');
  const [lgpdAcknowledged, setLgpdAcknowledged] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useSeo({
    title: 'Contato',
    description: `Fale com a ${settings.brand_name} em ${settings.location_label} via WhatsApp, Instagram ou formulário seguro.`,
  });

  const waUrl = buildWhatsAppUrl(WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const parsed = contactFormSchema.safeParse({
      senderName,
      contactChannel,
      subject,
      message,
      lgpdAcknowledged,
    });

    if (!parsed.success) {
      setFeedback({ type: 'error', text: parsed.error.issues[0]?.message ?? 'Verifique os campos.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContactMessage({
        ...parsed.data,
        turnstileToken: turnstileToken || undefined,
        website,
      });
      setFeedback({ type: 'success', text: res.message });
      setSenderName('');
      setContactChannel('');
      setMessage('');
      setLgpdAcknowledged(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao enviar mensagem.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">Fale Conosco</span>
            <h1 className="section-title text-metallic">Contato Direto</h1>
            <p className="section-subtitle">
              Coletamos apenas os dados mínimos necessários para responder ao seu atendimento (LGPD).
            </p>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <div className="card__body form-stack">
              <h2 className="font-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
                Canais Oficiais
              </h2>

              <div className="alert">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <MapPin size={17} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
                  <strong>Localização</strong>
                </div>
                <p className="text-muted" style={{ margin: 0 }}>{settings.location_label}</p>
              </div>

              <div className="alert">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <MessageCircle size={17} style={{ color: '#4ade80' }} aria-hidden="true" />
                  <strong>WhatsApp Comercial</strong>
                </div>
                <p className="text-muted" style={{ margin: '0 0 0.75rem' }}>
                  {BRAND_CONSTANTS.whatsappDisplay}
                </p>
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
                  Abrir conversa no WhatsApp
                </a>
              </div>

              <div className="alert">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <Instagram size={17} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
                  <strong>Instagram Oficial</strong>
                </div>
                <a
                  href={BRAND_CONSTANTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--accent-gold-soft)', textDecoration: 'underline' }}
                >
                  {settings.instagram_handle}
                </a>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__body">
              <h2 className="font-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                Enviar Mensagem
              </h2>

              <form onSubmit={handleSubmit} className="form-stack" noValidate>
                {/* Campo honeypot oculto para mitigação anti-spam */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Não preencha este campo</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="contact-name">Nome *</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={120}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Seu nome"
                  />
                </div>

                <div className="field">
                  <label htmlFor="contact-channel">WhatsApp ou E-mail para retorno *</label>
                  <input
                    id="contact-channel"
                    type="text"
                    required
                    maxLength={160}
                    value={contactChannel}
                    onChange={(e) => setContactChannel(e.target.value)}
                    placeholder="(51) 99999-9999 ou seu@email.com"
                  />
                  <span className="field-hint">Não solicitamos CPF nem documentos pessoais neste formulário.</span>
                </div>

                <div className="field">
                  <label htmlFor="contact-subject">Assunto *</label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={140}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="contact-message">Mensagem *</label>
                  <textarea
                    id="contact-message"
                    required
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Escreva sua dúvida sobre filhotes, cães adultos ou ninhadas…"
                  />
                </div>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={lgpdAcknowledged}
                    onChange={(e) => setLgpdAcknowledged(e.target.checked)}
                  />
                  <span>
                    Estou ciente de que meus dados serão utilizados exclusivamente para responder a este
                    contato, conforme a{' '}
                    <Link to="/politica-de-privacidade" style={{ color: '#93c5fd', textDecoration: 'underline' }}>
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>

                <TurnstileWidget onVerify={setTurnstileToken} />

                {feedback && (
                  <div className={`alert alert--${feedback.type === 'success' ? 'success' : 'error'}`} role="status">
                    {feedback.text}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={15} aria-hidden="true" />
                  {submitting ? 'Enviando…' : 'Enviar mensagem'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
