import { z } from 'zod';
import { isSafeHttpsUrl } from '@/utils/security';

export const animalFormSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do animal (mín. 2 caracteres).').max(120),
  slug: z
    .string()
    .trim()
    .min(2, 'Informe a URL amigável (slug).')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífen.'),
  category: z.enum(['filhote', 'adulto']),
  sex: z.enum(['macho', 'femea']),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data de nascimento válida.')
    .refine((val) => {
      const d = new Date(`${val}T00:00:00`);
      const today = new Date();
      return d <= today && d >= new Date('2000-01-01T00:00:00');
    }, 'A data de nascimento não pode ser futura.'),
  litter_id: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(4000).default(''),
  lineage_info: z.string().trim().max(2000).nullable().optional(),
  pedigree_documented: z.boolean().default(false),
  pedigree_info: z.string().trim().max(1000).nullable().optional(),
  vaccination_confirmed: z.boolean().default(false),
  vaccination_info: z.string().trim().max(1500).nullable().optional(),
  veterinary_confirmed: z.boolean().default(false),
  veterinary_info: z.string().trim().max(1500).nullable().optional(),
  availability: z.enum(['disponivel', 'reservado', 'vendido', 'indisponivel']),
  price_brl: z.string().trim().optional(),
  show_price: z.boolean().default(false),
  video_url: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isSafeHttpsUrl(val), 'URL de vídeo deve utilizar HTTPS válido.'),
  is_published: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_plantel: z.boolean().default(false),
  sire_animal_id: z.string().uuid().nullable().optional(),
  dam_animal_id: z.string().uuid().nullable().optional(),
  sire_name: z.string().trim().max(120).nullable().optional(),
  dam_name: z.string().trim().max(120).nullable().optional(),
  color_coat: z.string().trim().max(80).nullable().optional(),
  weight_kg: z.string().trim().max(40).nullable().optional(),
  bloodline_tag: z.string().trim().max(80).nullable().optional(),
});

export type AnimalFormInput = z.infer<typeof animalFormSchema>;

export const litterFormSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da ninhada.').max(140),
  slug: z
    .string()
    .trim()
    .min(2, 'Informe a URL amigável da ninhada.')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífen.'),
  birth_date: z
    .string()
    .optional()
    .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), 'Data inválida.'),
  sire_name: z.string().trim().max(120).optional(),
  dam_name: z.string().trim().max(120).optional(),
  sire_animal_id: z.string().uuid().nullable().optional(),
  dam_animal_id: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(3000).optional(),
  status: z.enum(['planejada', 'em_andamento', 'disponivel', 'encerrada']),
  is_published: z.boolean().default(false),
  is_featured: z.boolean().default(false),
});

export const testimonialFormSchema = z
  .object({
    client_name: z.string().trim().min(2, 'Informe o nome do cliente.').max(100),
    client_city: z.string().trim().max(100).optional(),
    animal_reference: z.string().trim().max(120).optional(),
    content: z.string().trim().min(10, 'O depoimento deve ter pelo menos 10 caracteres.').max(1200),
    has_publication_consent: z.boolean(),
    consent_notes: z.string().trim().max(500).optional(),
    is_published: z.boolean().default(false),
  })
  .refine((data) => !data.is_published || data.has_publication_consent, {
    message: 'Só é permitido publicar depoimentos com autorização expressa do cliente registrada.',
    path: ['has_publication_consent'],
  });

export const contactFormSchema = z.object({
  senderName: z.string().trim().min(2, 'Informe seu nome.').max(120),
  contactChannel: z
    .string()
    .trim()
    .min(5, 'Informe seu WhatsApp ou e-mail para retorno.')
    .max(160),
  subject: z.string().trim().min(2, 'Informe o assunto.').max(140),
  message: z.string().trim().min(5, 'Escreva sua mensagem.').max(2000),
  lgpdAcknowledged: z.boolean().refine((v) => v === true, {
    message: 'Confirme ciência da Política de Privacidade para enviar.',
  }),
});

export const lgpdRequestFormSchema = z.object({
  requesterName: z.string().trim().min(2, 'Informe seu nome completo.').max(120),
  requesterEmail: z.string().trim().email('Informe um e-mail válido para retorno.').max(254),
  requestType: z.enum([
    'confirmacao_tratamento',
    'acesso_dados',
    'correcao_dados',
    'anonimizacao_bloqueio_eliminacao',
    'eliminacao_consentimento',
    'informacao_compartilhamento',
    'revogacao_consentimento',
    'outro',
  ]),
  details: z
    .string()
    .trim()
    .min(10, 'Descreva sua solicitação com pelo menos 10 caracteres.')
    .max(2000),
});

export const reservationFormSchema = z.object({
  customerName: z.string().trim().min(2, 'Informe seu nome completo.').max(120),
  customerEmail: z.string().trim().email('Informe um e-mail válido.').max(254),
  customerCpf: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length === 11, 'Informe um CPF válido com 11 dígitos.'),
  customerRg: z.string().trim().min(4, 'Informe o número do seu RG.').max(30),
  customerBirthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data de nascimento válida.')
    .refine((val) => {
      const d = new Date(`${val}T00:00:00`);
      const today = new Date();
      return d <= today && d >= new Date('1910-01-01T00:00:00');
    }, 'Informe uma data de nascimento válida.'),
  customerWhatsapp: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Informe seu telefone celular com DDD.'),
  customerLandline: z.string().trim().max(40).optional(),
  addressStreet: z.string().trim().min(3, 'Informe seu endereço completo (rua e número).').max(180),
  addressNeighborhood: z.string().trim().min(2, 'Informe seu bairro.').max(120),
  addressZip: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length === 8, 'Informe um CEP válido com 8 dígitos.'),
  addressComplement: z.string().trim().max(120).optional(),
  customerCity: z.string().trim().min(2, 'Informe sua cidade.').max(120),
  addressState: z.string().trim().min(2, 'Selecione o Estado (UF).').max(40),
  interestType: z.enum(['filhote', 'ninhada', 'lista_espera']),
  animalId: z.string().optional(),
  litterId: z.string().optional(),
  puppyQuantity: z.coerce
    .number()
    .int('Informe uma quantidade inteira.')
    .min(1, 'A quantidade mínima é 1 filhote.')
    .max(10, 'A quantidade máxima por ficha é 10 filhotes.'),
  animalName: z.string().trim().min(2, 'Informe o nome do filhote ou da ninhada desejada.').max(120),
  puppyBreed: z.string().trim().min(2, 'Selecione a raça do filhote.').max(80),
  preferredSex: z.enum(['macho', 'femea', 'indiferente']),
  preferredColor: z.string().trim().min(2, 'Informe a cor/pelagem desejada do filhote.').max(80),
  deliveryMethod: z.string().trim().min(2, 'Selecione a forma de entrega do filhote.').max(120),
  paymentMethod: z.string().trim().min(2, 'Selecione a forma de pagamento.').max(120),
  notes: z.string().trim().max(1500).optional(),
  lgpdAcknowledged: z.boolean().refine((v) => v === true, {
    message: 'Confirme ciência da Política de Privacidade (LGPD) para enviar a ficha de reserva.',
  }),
});
