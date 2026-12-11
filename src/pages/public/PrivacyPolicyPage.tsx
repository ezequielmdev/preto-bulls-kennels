import { Link } from 'react-router-dom';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';

export function PrivacyPolicyPage() {
  const { settings } = useSite();

  useSeo({
    title: 'Política de Privacidade (LGPD)',
    description: `Política de Privacidade e proteção de dados pessoais da ${settings.brand_name} conforme a Lei nº 13.709/2018 (LGPD).`,
  });

  const controllerName = settings.lgpd_controller_name || '[A preencher pelo controlador no Painel Administrativo]';
  const controllerDoc = settings.lgpd_controller_document || '[CPF/CNPJ a preencher pelo controlador, se aplicável]';
  const controllerAddress =
    settings.lgpd_controller_address || 'Porto Alegre – RS (endereço completo a definir pelo controlador)';
  const dpoName = settings.lgpd_dpo_name || '[Responsável / Encarregado a definir pelo controlador]';
  const dpoEmail = settings.lgpd_dpo_email || '[E-mail de privacidade a definir pelo controlador]';

  return (
    <section className="section">
      <div className="container prose">
        <span className="eyebrow">Lei nº 13.709/2018 (LGPD)</span>
        <h1 className="section-title text-metallic">Política de Privacidade</h1>

        <div className="alert alert--warning" style={{ marginTop: '1.25rem' }}>
          <strong>Aviso importante:</strong> Este documento constitui uma base técnica e informativa inicial,
          sujeita à revisão pelo responsável pelo negócio e por profissional jurídico antes da publicação final.
          A existência desta página não implica declaração automática de conformidade legal sem a devida
          revisão e adoção contínua dos processos internos.
        </div>

        <h2>1. Identificação do Controlador</h2>
        <ul>
          <li><strong>Marca:</strong> {settings.brand_name}</li>
          <li><strong>Controlador (Razão Social ou Responsável Legal):</strong> {controllerName}</li>
          <li><strong>Documento (CNPJ/CPF, se aplicável):</strong> {controllerDoc}</li>
          <li><strong>Localização / Endereço:</strong> {controllerAddress}</li>
          <li><strong>Encarregado pelo Tratamento de Dados (DPO / Canal LGPD):</strong> {dpoName} — {dpoEmail}</li>
        </ul>

        <h2>2. Quais Dados Pessoais Coletamos (Minimização)</h2>
        <p>
          Aplicamos o princípio da minimização de dados (Art. 6º, III da LGPD). Coletamos exclusivamente os dados
          estritamente necessários para a finalidade informada:
        </p>
        <ul>
          <li><strong>Navegação no catálogo público:</strong> não exigimos cadastro nem coletamos dados pessoais identificáveis para visualizar os animais publicados.</li>
          <li><strong>Formulário de contato:</strong> nome, canal de retorno informado (WhatsApp ou e-mail), assunto e mensagem. Não solicitamos CPF, RG ou endereço completo neste formulário.</li>
          <li><strong>Solicitações de titulares (LGPD):</strong> nome, e-mail de retorno, tipo de direito exercido e detalhes necessários para localizar e atender a requisição.</li>
          <li><strong>Depoimentos de clientes:</strong> publicados apenas mediante autorização expressa registrada do titular.</li>
          <li><strong>Segurança e prevenção a abusos:</strong> identificadores técnicos derivados com hash irreversível para controle de taxa (rate limiting) e prevenção a ataques automatizados.</li>
        </ul>

        <h2>3. Finalidades e Bases Legais</h2>
        <ul>
          <li>Responder a dúvidas sobre filhotes, cães adultos, ninhadas e visitas (procedimentos preliminares relacionados a contrato ou legítimo interesse / solicitação do titular).</li>
          <li>Cumprir obrigações legais e regulatórias, incluindo atendimento aos direitos previstos na LGPD.</li>
          <li>Proteger a segurança da plataforma, prevenir fraudes, spam e acessos não autorizados.</li>
          <li>Publicação de depoimentos reais apenas quando houver consentimento expresso do titular.</li>
        </ul>

        <h2>4. Armazenamento e Compartilhamento</h2>
        <p>
          Os dados enviados pelos formulários são processados e armazenados em infraestrutura gerenciada de banco
          de dados (Supabase / PostgreSQL) com controle de acesso estrito (Row Level Security). O frontend
          estático é distribuído via GitHub Pages sem armazenar dados pessoais de visitantes.
        </p>
        <p>
          Não comercializamos dados pessoais. O compartilhamento restringe-se aos provedores estritamente
          necessários à operação técnica (infraestrutura de banco de dados/armazenamento e verificação anti-bot,
          quando habilitada) ou mediante obrigação legal/judicial. Caso opte por iniciar conversa via WhatsApp, o
          tratamento na plataforma WhatsApp segue também os termos e política daquele serviço.
        </p>

        <h2>5. Retenção e Eliminação</h2>
        <ul>
          <li><strong>Mensagens de contato:</strong> mantidas por até {settings.lgpd_retention_contact_days} dias após o registro, sendo posteriormente anonimizadas ou eliminadas, salvo obrigação legal ou relação contratual em vigor.</li>
          <li><strong>Registros de auditoria administrativa e segurança:</strong> mantidos por até {settings.lgpd_retention_audit_days} dias para proteção contra incidentes e prestação de contas.</li>
          <li><strong>Solicitações LGPD:</strong> preservadas pelo prazo necessário à comprovação do atendimento ao titular.</li>
        </ul>

        <h2>6. Segurança da Informação</h2>
        <p>
          Adotamos medidas técnicas e administrativas como criptografia em trânsito (HTTPS), políticas de acesso
          por linha no banco de dados (RLS), autenticação multifator (MFA) para administradores, validação de
          arquivos enviados, proteção contra força bruta e registros imutáveis de auditoria administrativa.
        </p>

        <h2>7. Direitos dos Titulares (Art. 18 da LGPD)</h2>
        <p>
          Você pode solicitar a qualquer momento: confirmação da existência de tratamento, acesso aos dados,
          correção, anonimização/bloqueio/eliminação de dados desnecessários, eliminação de dados tratados com
          consentimento, informações sobre compartilhamento e revogação do consentimento.
        </p>
        <p>
          <Link to="/privacidade/solicitacao" className="btn btn-primary btn-sm">
            Abrir Canal de Solicitação do Titular (LGPD)
          </Link>
        </p>
      </div>
    </section>
  );
}
