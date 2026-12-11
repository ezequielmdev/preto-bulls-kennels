import { MessageCircle } from 'lucide-react';
import { useSite } from '@/contexts/SiteContext';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';

export function FloatingWhatsApp({ customMessage }: { customMessage?: string }) {
  const { settings } = useSite();
  const url = buildWhatsAppUrl(customMessage ?? WHATSAPP_MESSAGES.general(), settings.whatsapp_number);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-fab"
      aria-label="Conversar pelo WhatsApp com a Preto Bulls Kennels"
    >
      <MessageCircle size={20} aria-hidden="true" />
      <span>WhatsApp</span>
    </a>
  );
}
