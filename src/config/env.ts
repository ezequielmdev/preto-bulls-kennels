import type { SiteSettings } from '@/types/domain';

export const BRAND_CONSTANTS = {
  brandName: 'PRETO BULLS KENNELS',
  subtitle: 'Excelência, dedicação e criação responsável',
  location: 'Porto Alegre – RS',
  instagramHandle: '@pretobullkennel',
  instagramUrl: 'https://www.instagram.com/pretobullkennel/',
  youtubeHandle: '@pretobullkennel2778',
  youtubeUrl: 'https://www.youtube.com/@pretobullkennel2778',
  facebookHandle: 'preto.bullskennels',
  facebookUrl: 'https://www.facebook.com/preto.bullskennels',
  whatsappDisplay: '(51) 98186-7645',
  whatsappNumber: '5551981867645',
  whatsappBaseUrl: 'https://wa.me/5551981867645',
  defaultLogoPath: `${import.meta.env.BASE_URL}brand/logo-preto-bulls.png`,
  defaultHeroImagePath: `${import.meta.env.BASE_URL}brand/hero-pit-monster.jpg?v=2`,
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  brand_name: BRAND_CONSTANTS.brandName,
  subtitle: BRAND_CONSTANTS.subtitle,
  location_label: BRAND_CONSTANTS.location,
  instagram_handle: BRAND_CONSTANTS.instagramHandle,
  whatsapp_number: BRAND_CONSTANTS.whatsappNumber,
  logo_url: null,
  logo_storage_path: null,
  hero_image_url: null,
  hero_image_storage_path: null,
  about_title: 'Criação Responsável em Porto Alegre – RS',
  about_text:
    'A PRETO BULLS KENNELS atua em Porto Alegre – RS com dedicação exclusiva à criação responsável de cães Pit Monster, priorizando bem-estar animal, transparência documental e acompanhamento próximo de cada tutor.',
  seo_description:
    'PRETO BULLS KENNELS — Excelência, dedicação e criação responsável de cães Pit Monster em Porto Alegre – RS.',
  canonical_url: import.meta.env.VITE_SITE_URL || null,
  lgpd_controller_name: null,
  lgpd_controller_document: null,
  lgpd_controller_address: null,
  lgpd_dpo_name: null,
  lgpd_dpo_email: null,
  lgpd_retention_contact_days: 365,
  lgpd_retention_audit_days: 1095,
  updated_at: new Date(0).toISOString(),
};

export const ENV_CONFIG = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL ?? '').trim(),
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
  siteUrl: (import.meta.env.VITE_SITE_URL ?? '').trim(),
  basePath: (import.meta.env.VITE_BASE_PATH ?? '/').trim(),
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim(),
} as const;

export function isSupabaseConfigured(): boolean {
  return (
    ENV_CONFIG.supabaseUrl.startsWith('https://') &&
    ENV_CONFIG.supabaseUrl.includes('.supabase.co') &&
    ENV_CONFIG.supabaseAnonKey.length > 20 &&
    !ENV_CONFIG.supabaseAnonKey.includes('sua-chave')
  );
}
