import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ENV_CONFIG } from '@/config/env';
import { AuthProvider } from '@/contexts/AuthContext';
import { SiteProvider } from '@/contexts/SiteContext';

// Public Pages
import { HomePage } from '@/pages/public/HomePage';
import { CatalogPage } from '@/pages/public/CatalogPage';
import { PlantelPage } from '@/pages/public/PlantelPage';
import { ReservationPage } from '@/pages/public/ReservationPage';
import { AnimalDetailPage } from '@/pages/public/AnimalDetailPage';
import { LittersPage } from '@/pages/public/LittersPage';
import { LitterDetailPage } from '@/pages/public/LitterDetailPage';
import { GalleryPage } from '@/pages/public/GalleryPage';
import { TestimonialsPage } from '@/pages/public/TestimonialsPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { PrivacyPolicyPage } from '@/pages/public/PrivacyPolicyPage';
import { CookiesPolicyPage } from '@/pages/public/CookiesPolicyPage';
import { TermsOfUsePage } from '@/pages/public/TermsOfUsePage';
import { LgpdRequestPage } from '@/pages/public/LgpdRequestPage';

// Lazy-loaded Admin Shell & Pages (visitantes públicos nunca baixam código administrativo)
const AdminGuard = lazy(() =>
  import('@/components/admin/AdminGuard').then((m) => ({ default: m.AdminGuard })),
);
const AdminLayout = lazy(() =>
  import('@/components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminRecoveryPage = lazy(() =>
  import('@/pages/admin/AdminRecoveryPage').then((m) => ({ default: m.AdminRecoveryPage })),
);
const AdminResetPasswordPage = lazy(() =>
  import('@/pages/admin/AdminRecoveryPage').then((m) => ({ default: m.AdminResetPasswordPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminReservationsPage = lazy(() =>
  import('@/pages/admin/AdminReservationsPage').then((m) => ({ default: m.AdminReservationsPage })),
);
const AdminAnimalsPage = lazy(() =>
  import('@/pages/admin/AdminAnimalsPage').then((m) => ({ default: m.AdminAnimalsPage })),
);
const AdminAnimalFormPage = lazy(() =>
  import('@/pages/admin/AdminAnimalFormPage').then((m) => ({ default: m.AdminAnimalFormPage })),
);
const AdminLittersPage = lazy(() =>
  import('@/pages/admin/AdminLittersPage').then((m) => ({ default: m.AdminLittersPage })),
);
const AdminGalleryPage = lazy(() =>
  import('@/pages/admin/AdminGalleryPage').then((m) => ({ default: m.AdminGalleryPage })),
);
const AdminTestimonialsPage = lazy(() =>
  import('@/pages/admin/AdminTestimonialsPage').then((m) => ({ default: m.AdminTestimonialsPage })),
);
const AdminContentSettingsPage = lazy(() =>
  import('@/pages/admin/AdminContentSettingsPage').then((m) => ({ default: m.AdminContentSettingsPage })),
);
const AdminLgpdContactsPage = lazy(() =>
  import('@/pages/admin/AdminLgpdContactsPage').then((m) => ({ default: m.AdminLgpdContactsPage })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminSecurityPage = lazy(() =>
  import('@/pages/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage })),
);
const AdminAuditPage = lazy(() =>
  import('@/pages/admin/AdminAuditPage').then((m) => ({ default: m.AdminAuditPage })),
);

function RouteLoadingFallback() {
  return (
    <section className="section">
      <div className="container">
        <p className="text-muted">Carregando módulo…</p>
      </div>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state">
          <h1>Página não encontrada (404)</h1>
          <p>O endereço acessado não existe ou foi movido.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Voltar à página inicial
          </Link>
        </div>
      </div>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* Rotas Públicas */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/filhotes" element={<CatalogPage category="filhote" />} />
          <Route path="/plantel" element={<PlantelPage />} />
          <Route path="/adultos" element={<CatalogPage category="adulto" />} />
          <Route path="/animais/:slug" element={<AnimalDetailPage />} />
          <Route path="/ninhadas" element={<LittersPage />} />
          <Route path="/ninhadas/:slug" element={<LitterDetailPage />} />
          <Route path="/reserva" element={<ReservationPage />} />
          <Route path="/galeria" element={<GalleryPage />} />
          <Route path="/depoimentos" element={<TestimonialsPage />} />
          <Route path="/contato" element={<ContactPage />} />
          <Route path="/politica-de-privacidade" element={<PrivacyPolicyPage />} />
          <Route path="/politica-de-cookies" element={<CookiesPolicyPage />} />
          <Route path="/termos-de-uso" element={<TermsOfUsePage />} />
          <Route path="/privacidade/solicitacao" element={<LgpdRequestPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Autenticação Administrativa (SEM cadastro público!) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/recuperar-senha" element={<AdminRecoveryPage />} />
        <Route path="/admin/redefinir-senha" element={<AdminResetPasswordPage />} />

        {/* Painel Administrativo Protegido (RBAC + MFA/AAL2) */}
        <Route path="/admin" element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="reservas" element={<AdminReservationsPage />} />
            <Route path="animais" element={<AdminAnimalsPage />} />
            <Route path="animais/novo" element={<AdminAnimalFormPage />} />
            <Route path="animais/:id" element={<AdminAnimalFormPage />} />
            <Route path="ninhadas" element={<AdminLittersPage />} />
            <Route path="galeria" element={<AdminGalleryPage />} />
            <Route path="depoimentos" element={<AdminTestimonialsPage />} />
            <Route path="conteudo" element={<AdminContentSettingsPage mode="content" />} />
            <Route path="lgpd" element={<AdminLgpdContactsPage />} />
            <Route path="usuarios" element={<AdminUsersPage />} />
            <Route path="configuracoes" element={<AdminContentSettingsPage mode="settings" />} />
            <Route path="seguranca" element={<AdminSecurityPage />} />
            <Route path="auditoria" element={<AdminAuditPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

export function App() {
  const basename = ENV_CONFIG.basePath === '/' ? undefined : ENV_CONFIG.basePath.replace(/\/$/, '');
  return (
    <BrowserRouter basename={basename}>
      <SiteProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </SiteProvider>
    </BrowserRouter>
  );
}

export default App;
