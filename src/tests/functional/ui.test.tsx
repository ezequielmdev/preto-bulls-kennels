import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '@/App';
import { AuthProvider } from '@/contexts/AuthContext';
import { SiteProvider } from '@/contexts/SiteContext';
import { clearCookiePreferences } from '@/utils/cookieConsent';

function renderAt(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <SiteProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </SiteProvider>
    </MemoryRouter>,
  );
}

describe('Interface Pública, LGPD e Proteção de Rotas Admin', () => {
  beforeEach(() => {
    clearCookiePreferences();
  });

  it('renderiza a página inicial com marca, subtítulo, localização, CTAs e banner de cookies LGPD', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: /PRETO BULLS KENNELS/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Excelência, dedicação e criação responsável/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Porto Alegre – RS/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /CONHEÇA NOSSOS CÃES/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /FALE CONOSCO/i }).length).toBeGreaterThan(0);

    // Banner LGPD presente com as 3 opções obrigatórias
    expect(screen.getByRole('button', { name: /Aceitar todos/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Rejeitar não essenciais/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Personalizar preferências/i })).toBeInTheDocument();
  });

  it('abre modal de cookies sem caixas pré-marcadas para cookies não essenciais', () => {
    renderAt('/');
    fireEvent.click(screen.getByRole('button', { name: /Personalizar preferências/i }));
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBe(2);
    checkboxes.forEach((cb) => {
      expect(cb).not.toBeChecked();
    });
  });

  it('renderiza Política de Privacidade sem inventar CNPJ/dados falsos do controlador', () => {
    renderAt('/politica-de-privacidade');
    expect(screen.getByRole('heading', { level: 1, name: /Política de Privacidade/i })).toBeInTheDocument();
    expect(screen.getAllByText(/A preencher pelo controlador/i).length).toBeGreaterThan(0);
  });

  it('impede acesso de visitantes não autenticados ao dashboard administrativo', () => {
    renderAt('/admin');
    expect(screen.queryByRole('heading', { name: /Dashboard Administrativo/i })).not.toBeInTheDocument();
  });

  it('oculta links públicos do painel admin e abre /admin após 7 cliques em Porto Alegre – RS no Atendimento', async () => {
    renderAt('/');
    expect(screen.queryByRole('link', { name: /Painel Administrativo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Área Administrativa/i })).not.toBeInTheDocument();

    const atendimentoHeading = screen.getByRole('heading', { name: /Atendimento/i });
    const atendimentoSection = atendimentoHeading.parentElement!;
    const locationItem = atendimentoSection.querySelector('li')!;
    for (let i = 0; i < 7; i++) {
      fireEvent.click(locationItem);
    }
    await waitFor(() => {
      expect(screen.queryByRole('heading', { level: 1, name: /PRETO BULLS KENNELS/i })).not.toBeInTheDocument();
    });
  });

  it('renderiza a página Nosso Plantel (/plantel) com filtros de Padreadores e Matrizes', () => {
    renderAt('/plantel');
    expect(screen.getByRole('heading', { level: 1, name: /Nosso Plantel/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Padreadores/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Matrizes/i })).toBeInTheDocument();
  });

  it('renderiza a página de Reserva (/reserva) com acordeões, dados do proprietário, documentos, filhote e pagamento', () => {
    renderAt('/reserva');
    expect(screen.getByRole('heading', { level: 1, name: /Reserva de Filhote/i })).toBeInTheDocument();
    expect(screen.getByText(/Reserva de filhote \(Clique para ler\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Entrega do filhote \(Clique para ler\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/CPF \(obrigatório\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Foto do RG, CPF ou CNH/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Foto do Comprovante de Residência/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/RAÇA DO FILHOTE/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/FORMA DO PAGAMENTO/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ENVIAR RESERVA/i })).toBeInTheDocument();
  });
});
