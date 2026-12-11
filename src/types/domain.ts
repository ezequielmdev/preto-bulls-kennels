export type AdminRole = 'super_admin' | 'admin' | 'editor';
export type AnimalCategory = 'filhote' | 'adulto';
export type AnimalSex = 'macho' | 'femea';
export type AnimalAvailability = 'disponivel' | 'reservado' | 'vendido' | 'indisponivel';
export type LitterStatus = 'planejada' | 'em_andamento' | 'disponivel' | 'encerrada';
export type GalleryCategory =
  | 'filhotes'
  | 'adultos'
  | 'matrizes'
  | 'padreadores'
  | 'ninhadas'
  | 'estrutura'
  | 'eventos';

export type LgpdRequestType =
  | 'confirmacao_tratamento'
  | 'acesso_dados'
  | 'correcao_dados'
  | 'anonimizacao_bloqueio_eliminacao'
  | 'eliminacao_consentimento'
  | 'informacao_compartilhamento'
  | 'revogacao_consentimento'
  | 'outro';

export type LgpdRequestStatus = 'pendente' | 'em_analise' | 'atendida' | 'recusada';
export type SecuritySeverity = 'info' | 'warning' | 'high' | 'critical';
export type ReservationStatus =
  | 'nova'
  | 'em_contato'
  | 'aguardando_sinal'
  | 'confirmada'
  | 'concluida'
  | 'cancelada';
export type ReservationInterestType = 'filhote' | 'ninhada' | 'lista_espera';
export type PreferredSex = 'macho' | 'femea' | 'indiferente';

export interface AnimalParentSummary {
  id: string;
  name: string;
  slug: string;
  sex: AnimalSex;
  color_coat?: string | null;
  bloodline_tag?: string | null;
  primary_image_url: string | null;
}

export interface AdminProfile {
  id: string;
  display_name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  mfa_enforced: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  subtitle: string;
  location_label: string;
  instagram_handle: string;
  whatsapp_number: string;
  logo_url: string | null;
  logo_storage_path: string | null;
  hero_image_url: string | null;
  hero_image_storage_path: string | null;
  about_title: string;
  about_text: string;
  seo_description: string;
  canonical_url: string | null;
  lgpd_controller_name: string | null;
  lgpd_controller_document: string | null;
  lgpd_controller_address: string | null;
  lgpd_dpo_name: string | null;
  lgpd_dpo_email: string | null;
  lgpd_retention_contact_days: number;
  lgpd_retention_audit_days: number;
  updated_at: string;
}

export interface AnimalMedia {
  id: string;
  animal_id: string;
  storage_path: string;
  public_url: string;
  media_type: 'image' | 'video';
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface Animal {
  id: string;
  name: string;
  slug: string;
  category: AnimalCategory;
  sex: AnimalSex;
  birth_date: string;
  litter_id: string | null;
  description: string;
  lineage_info: string | null;
  pedigree_documented: boolean;
  pedigree_info: string | null;
  vaccination_confirmed: boolean;
  vaccination_info: string | null;
  veterinary_confirmed: boolean;
  veterinary_info: string | null;
  availability: AnimalAvailability;
  price_cents: number | null;
  show_price: boolean;
  video_url: string | null;
  is_published: boolean;
  is_featured: boolean;
  display_order: number;
  sire_animal_id?: string | null;
  dam_animal_id?: string | null;
  sire_name?: string | null;
  dam_name?: string | null;
  is_plantel?: boolean;
  color_coat?: string | null;
  weight_kg?: string | null;
  bloodline_tag?: string | null;
  created_at: string;
  updated_at: string;
  media?: AnimalMedia[];
  litter?: Pick<Litter, 'id' | 'name' | 'slug' | 'sire_animal_id' | 'dam_animal_id' | 'sire_name' | 'dam_name'> | null;
  sire?: AnimalParentSummary | null;
  dam?: AnimalParentSummary | null;
}

export interface LitterMedia {
  id: string;
  litter_id: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  sort_order: number;
  created_at: string;
}

export interface Litter {
  id: string;
  name: string;
  slug: string;
  birth_date: string | null;
  sire_name: string | null;
  dam_name: string | null;
  sire_animal_id: string | null;
  dam_animal_id: string | null;
  description: string | null;
  cover_image_url: string | null;
  cover_storage_path: string | null;
  status: LitterStatus;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  media?: LitterMedia[];
  puppies?: Animal[];
  sire?: AnimalParentSummary | null;
  dam?: AnimalParentSummary | null;
}

export interface GalleryItem {
  id: string;
  category: GalleryCategory;
  title: string;
  caption: string | null;
  alt_text: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  client_city: string | null;
  animal_reference: string | null;
  content: string;
  photo_url: string | null;
  photo_storage_path: string | null;
  has_publication_consent: boolean;
  consent_recorded_at: string | null;
  consent_notes: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  contact_channel: string;
  subject: string;
  message: string;
  animal_slug: string | null;
  lgpd_acknowledged: boolean;
  status: 'novo' | 'em_atendimento' | 'arquivado' | 'anonimizado';
  created_at: string;
  expires_at: string;
}

export interface LgpdRequest {
  id: string;
  protocol_code: string;
  requester_name: string;
  requester_email: string;
  request_type: LgpdRequestType;
  details: string;
  status: LgpdRequestStatus;
  identity_verified: boolean;
  admin_response: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: AdminRole | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  changed_fields: Record<string, unknown>;
  created_at: string;
}

export interface SecurityEvent {
  id: number;
  event_type: string;
  severity: SecuritySeverity;
  source: string;
  identifier_hash: string | null;
  details: Record<string, unknown>;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
}

export interface PuppyReservation {
  id: string;
  protocol_code: string;
  customer_name: string;
  customer_whatsapp: string;
  customer_landline: string | null;
  customer_email: string | null;
  customer_cpf: string | null;
  customer_rg: string | null;
  customer_birth_date: string | null;
  address_street: string | null;
  address_neighborhood: string | null;
  address_zip: string | null;
  address_complement: string | null;
  customer_city: string;
  address_state: string | null;
  id_document_storage_path: string | null;
  residence_proof_storage_path: string | null;
  interest_type: ReservationInterestType;
  animal_id: string | null;
  animal_name: string | null;
  litter_id: string | null;
  litter_name: string | null;
  puppy_quantity: number;
  puppy_breed: string | null;
  preferred_sex: PreferredSex;
  preferred_color: string | null;
  delivery_method: string | null;
  payment_method: string | null;
  notes: string | null;
  lgpd_acknowledged: boolean;
  status: ReservationStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  preferences: boolean;
  decidedAt: string;
  policyVersion: string;
}
