import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';

export function TermsOfUsePage() {
  const { settings } = useSite();

  useSeo({
    title: 'Termos de Uso',
    description: `Termos de Uso da plataforma oficial ${settings.brand_name}.`,
  });

  return (
    <section className="section">
      <div className="container prose">
        <span className="eyebrow">Regras da Plataforma</span>
        <h1 className="section-title text-metallic">Termos de Uso</h1>

        <div className="alert alert--warning" style={{ marginTop: '1.25rem' }}>
          <strong>Aviso:</strong> Texto inicial sujeito à revisão pelo responsável pelo canil e por assessoria
          jurídica especializada.
        </div>

        <h2>1. Objetivo da Plataforma</h2>
        <p>
          Esta plataforma tem por finalidade divulgar o trabalho da {settings.brand_name} ({settings.location_label}),
          apresentar exemplares Pit Monster disponíveis, ninhadas, galeria oficial e facilitar o contato direto
          com interessados.
        </p>

        <h2>2. Informações dos Animais e Disponibilidade</h2>
        <p>
          As informações de disponibilidade, características, documentação de pedigree, vacinação e acompanhamento
          veterinário são atualizadas pelo administrador do canil. Reservas e aquisições são formalizadas
          diretamente com o proprietário, mediante confirmação documental e contratual fora do ambiente automatizado
          do site.
        </p>

        <h2>3. Propriedade Intelectual</h2>
        <p>
          Logotipo, fotografias oficiais, textos originais, identidade visual e código-fonte pertencem à{' '}
          {settings.brand_name} ou aos respectivos titulares devidamente licenciados. É vedada a reprodução não
          autorizada de fotografias ou materiais da marca.
        </p>

        <h2>4. Conduta e Segurança</h2>
        <p>
          É proibido tentar acessar áreas administrativas sem autorização, realizar varreduras abusivas, enviar
          conteúdo automatizado/spam ou tentar comprometer a disponibilidade e integridade da plataforma.
        </p>
      </div>
    </section>
  );
}
