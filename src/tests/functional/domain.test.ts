import { describe, expect, it, beforeEach } from 'vitest';
import { calculateAgeLabel, formatDatePtBr, formatPriceBrl } from '@/utils/format';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '@/utils/security';
import {
  clearCookiePreferences,
  readCookiePreferences,
  saveCookiePreferences,
} from '@/utils/cookieConsent';
import {
  animalFormSchema,
  contactFormSchema,
  lgpdRequestFormSchema,
  reservationFormSchema,
  testimonialFormSchema,
} from '@/utils/validation';
import { detectMimeFromMagicBytes } from '@/utils/fileValidation';

describe('Funcionalidades de domínio — PRETO BULLS KENNELS', () => {
  beforeEach(() => {
    clearCookiePreferences();
  });

  it('calcula idade automaticamente em dias, meses e anos', () => {
    const ref = new Date(2026, 11, 10); // 10/12/2026
    expect(calculateAgeLabel('2026-12-01', ref)).toBe('9 dias');
    expect(calculateAgeLabel('2026-09-10', ref)).toBe('3 meses');
    expect(calculateAgeLabel('2024-06-10', ref)).toBe('2 anos e 6 meses');
  });

  it('formata datas PT-BR e preços opcionais em BRL', () => {
    expect(formatDatePtBr('2026-05-18')).toBe('18/05/2026');
    expect(formatPriceBrl(350000)).toContain('3.500,00');
    expect(formatPriceBrl(null)).toBeNull();
  });

  it('constrói links do WhatsApp com número oficial e mensagens personalizadas', () => {
    const general = buildWhatsAppUrl(WHATSAPP_MESSAGES.general());
    expect(general).toContain('https://wa.me/5551981867645?text=');
    expect(decodeURIComponent(general)).toContain(
      'Olá! Conheci a Preto Bulls Kennels pelo site e gostaria de saber mais informações.',
    );

    const puppy = buildWhatsAppUrl(WHATSAPP_MESSAGES.puppy('Thor'));
    expect(decodeURIComponent(puppy)).toContain(
      'Olá! Tenho interesse no filhote Thor e gostaria de receber mais informações.',
    );

    const adult = buildWhatsAppUrl(WHATSAPP_MESSAGES.adult('Brutus'));
    expect(decodeURIComponent(adult)).toContain(
      'Olá! Tenho interesse no cão Brutus e gostaria de conversar.',
    );

    const litter = buildWhatsAppUrl(WHATSAPP_MESSAGES.litter('Ninhada A'));
    expect(decodeURIComponent(litter)).toContain(
      'Olá! Gostaria de saber mais sobre a ninhada Ninhada A.',
    );
  });

  it('persiste e lê preferências de cookies sem consentimento implícito inicial', () => {
    expect(readCookiePreferences()).toBeNull();
    saveCookiePreferences({ analytics: false, preferences: true });
    const loaded = readCookiePreferences();
    expect(loaded).not.toBeNull();
    expect(loaded?.essential).toBe(true);
    expect(loaded?.analytics).toBe(false);
    expect(loaded?.preferences).toBe(true);
  });

  it('valida formulários de animal, depoimento (consentimento obrigatório), contato e LGPD', () => {
    const validAnimal = animalFormSchema.safeParse({
      name: 'Titã',
      slug: 'tita',
      category: 'filhote',
      sex: 'macho',
      birth_date: '2026-08-01',
      availability: 'disponivel',
      is_published: true,
      is_featured: false,
    });
    expect(validAnimal.success).toBe(true);

    // Não permite publicar depoimento sem consentimento expresso do cliente
    const unauthorizedTestimonial = testimonialFormSchema.safeParse({
      client_name: 'Carlos',
      content: 'Excelente atendimento e cuidado com o filhote.',
      has_publication_consent: false,
      is_published: true,
    });
    expect(unauthorizedTestimonial.success).toBe(false);

    // Formulário de contato exige ciência LGPD
    const contactMissingLgpd = contactFormSchema.safeParse({
      senderName: 'João',
      contactChannel: '(51) 99999-9999',
      subject: 'Filhote',
      message: 'Gostaria de mais informações.',
      lgpdAcknowledged: false,
    });
    expect(contactMissingLgpd.success).toBe(false);

    const validLgpd = lgpdRequestFormSchema.safeParse({
      requesterName: 'Maria Silva',
      requesterEmail: 'maria@exemplo.com',
      requestType: 'acesso_dados',
      details: 'Solicito acesso aos dados eventualmente mantidos do meu contato.',
    });
    expect(validLgpd.success).toBe(true);

    // Ficha completa de reserva exige CPF, RG, endereço, filhote, entrega, pagamento e LGPD
    const validReservation = reservationFormSchema.safeParse({
      customerName: 'Carlos Souza',
      customerEmail: 'carlos@exemplo.com',
      customerCpf: '123.456.789-01',
      customerRg: '1098765432',
      customerBirthDate: '1992-05-15',
      customerWhatsapp: '(51) 99876-5432',
      addressStreet: 'Av. Protásio Alves, 1200',
      addressNeighborhood: 'Petrópolis',
      addressZip: '90410-000',
      customerCity: 'Porto Alegre',
      addressState: 'RS - Rio Grande do Sul',
      interestType: 'filhote',
      puppyQuantity: 1,
      animalName: 'Thor Pit Monster',
      puppyBreed: 'Pit Monster',
      preferredSex: 'macho',
      preferredColor: 'Blue Nose',
      deliveryMethod: 'Retirada presencial no canil (Porto Alegre – RS)',
      paymentMethod: 'PIX à vista',
      lgpdAcknowledged: true,
    });
    expect(validReservation.success).toBe(true);

    // Magic bytes de PDF válido para documentos privados
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x00, 0x00, 0x00]);
    expect(detectMimeFromMagicBytes(pdfHeader)).toEqual({ mime: 'application/pdf', ext: 'pdf' });
  });
});
