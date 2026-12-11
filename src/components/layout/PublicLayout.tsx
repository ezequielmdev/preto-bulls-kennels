import { Outlet } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { FloatingWhatsApp } from '@/components/common/FloatingWhatsApp';
import { CookieConsentManager } from '@/components/common/CookieConsentManager';

export function PublicLayout() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <main id="conteudo-principal" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CookieConsentManager />
    </div>
  );
}
