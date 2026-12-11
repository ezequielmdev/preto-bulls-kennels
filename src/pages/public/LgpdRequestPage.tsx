import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import { buildWhatsAppUrl } from '@/utils/security';

export function LgpdRequestPage() {
  const { settings, openCookieModal } = useSite();

  useSeo({
    title: 'LGPD e Direitos do Titular de Dados',
    description: `Compromisso de privacidade, proteção de dados e direitos previstos na Lei nº 13.709/2018 (LGPD) na ${settings.brand_name}.`,
  });

  const dpoName = settings.lgpd_dpo_name || 'Responsável pelo Tratamento de Dados';
  const dpoEmail = settings.lgpd_dpo_email;
  const waPrivacyUrl = buildWhatsAppUrl(
    `Olá! Gostaria de falar sobre privacidade e proteção de dados (LGPD) no site da ${settings.brand_name}.`,
    settings.whatsapp_number,
  );

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: '960px' }}>
        <div className="section-header" style={{ marginBottom: '2rem' }}>
          <div>
            <span className="eyebrow">
              <ShieldCheck size={14} aria-hidden="true" />
              Lei nº 13.709/2018 — LGPD
            </span>
            <h1 className="section-title text-metallic">Proteção de Dados e Direitos do Titular</h1>
            <p className="section-subtitle">
              A {settings.brand_name} trata a privacidade com seriedade e transparência, seguindo os princípios da
              Lei Geral de Proteção de Dados Pessoais (LGPD).
            </p>
          </div>
        </div>

        {/* Compromissos de Privacidade */}
        <div className="grid-cards" style={{ marginBottom: '2rem' }}>
          <div className="card">
            <div className="card__body">
              <Lock size={24} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
              <h2 className="font-heading" style={{ fontSize: '1.02rem', marginTop: '0.75rem' }}>
                Minimização de Dados
              </h2>
              <p className="text-muted" style={{ marginBottom: 0, fontSize: '0.9rem' }}>
                Não exigimos cadastro para navegar no catálogo de filhotes, cães adultos ou ninhadas, e não
                solicitamos CPF, RG ou documentos pessoais sensíveis no site.
              </p>
            </div>
          </div>

          <div className="card">
            <div className="card__body">
              <Eye size={24} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
              <h2 className="font-heading" style={{ fontSize: '1.02rem', marginTop: '0.75rem' }}>
                Transparência e Cookies
              </h2>
              <p className="text-muted" style={{ marginBottom: 0, fontSize: '0.9rem' }}>
                Não ativamos rastreadores publicitários sem sua escolha expressa. Você controla e pode alterar
                suas preferências de cookies a qualquer momento.
              </p>
            </div>
          </div>

          <div className="card">
            <div className="card__body">
              <CheckCircle2 size={24} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
              <h2 className="font-heading" style={{ fontSize: '1.02rem', marginTop: '0.75rem' }}>
                Autorização em Depoimentos
              </h2>
              <p className="text-muted" style={{ marginBottom: 0, fontSize: '0.9rem' }}>
                Depoimentos e registros de clientes são publicados exclusivamente mediante autorização expressa do
                titular e podem ser removidos mediante solicitação.
              </p>
            </div>
          </div>
        </div>

        {/* Direitos previstos no Art. 18 da LGPD */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.15rem' }}>
              Seus Direitos Garantidos pela LGPD (Art. 18)
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
              Nos termos da Lei nº 13.709/2018, todo titular de dados pessoais tem direito a:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.55rem', color: '#e2e8f0' }}>
              <li><strong>Confirmação e acesso:</strong> saber se existem dados pessoais tratados e acessar essas informações.</li>
              <li><strong>Correção:</strong> atualizar ou corrigir dados incompletos, inexatos ou desatualizados.</li>
              <li><strong>Anonimização, bloqueio ou eliminação:</strong> de dados desnecessários, excessivos ou tratados em desconformidade com a lei.</li>
              <li><strong>Revogação do consentimento:</strong> retirar a autorização concedida anteriormente (incluindo preferências de cookies e publicação de depoimentos).</li>
              <li><strong>Informação sobre compartilhamento:</strong> saber com quais provedores técnicos essenciais os dados eventualmente trafegam.</li>
              <li><strong>Eliminação após retenção:</strong> dados de atendimento são eliminados ou anonimizados após o prazo de retenção, ressalvadas obrigações legais.</li>
            </ul>
          </div>
        </div>

        {/* Canal informativo do Controlador e Controles Rápidos */}
        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.12rem' }}>
              Canal de Atendimento ao Titular e Documentos
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
              Caso tenha qualquer dúvida sobre como protegemos seus dados pessoais ou queira falar diretamente
              com o responsável pelo tratamento ({dpoName}), utilize nossos canais oficiais:
            </p>

            <div className="alert" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div>
                <strong>Marca / Controlador:</strong> {settings.lgpd_controller_name || settings.brand_name} —{' '}
                {settings.location_label}
              </div>
              {dpoEmail && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Mail size={15} style={{ color: 'var(--accent-gold-bright)' }} aria-hidden="true" />
                  <span>
                    E-mail de privacidade: <a href={`mailto:${dpoEmail}`} style={{ color: 'var(--accent-gold-soft)', textDecoration: 'underline' }}>{dpoEmail}</a>
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MessageCircle size={15} style={{ color: '#4ade80' }} aria-hidden="true" />
                <span>WhatsApp oficial: {BRAND_CONSTANTS.whatsappDisplay}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: '#94a3b8' }}>
                <Trash2 size={14} aria-hidden="true" />
                <span>Retenção máxima padrão de mensagens de atendimento: {settings.lgpd_retention_contact_days} dias.</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={openCookieModal}>
                <SlidersHorizontal size={14} aria-hidden="true" />
                Gerenciar Preferências de Cookies
              </button>
              <Link to="/politica-de-privacidade" className="btn btn-secondary btn-sm">
                <FileText size={14} aria-hidden="true" />
                Ler Política de Privacidade
              </Link>
              <a href={waPrivacyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
                <MessageCircle size={14} aria-hidden="true" />
                Falar pelo WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
