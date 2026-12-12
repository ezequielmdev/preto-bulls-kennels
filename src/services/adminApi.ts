import { requireSupabaseClient } from '@/services/supabaseClient';
import type {
  AdminProfile,
  AdminRole,
  Animal,
  AnimalAvailability,
  AnimalMedia,
  AuditLog,
  ContactMessage,
  GalleryCategory,
  GalleryItem,
  LgpdRequest,
  LgpdRequestStatus,
  Litter,
  PuppyReservation,
  ReservationStatus,
  SecurityEvent,
  SiteSettings,
  Testimonial,
} from '@/types/domain';
import { optimizeImageForUpload, validateMediaFile } from '@/utils/fileValidation';
import { generateSafeStoragePath, toSafeUserError } from '@/utils/security';

export interface DashboardMetrics {
  totalAnimals: number;
  availablePuppies: number;
  availableAdults: number;
  plantelCount: number;
  reserved: number;
  sold: number;
  publishedListings: number;
  pendingReservations: number;
  pendingLgpdRequests: number;
  unreadContacts: number;
  unresolvedAlerts: number;
  recentLogs: AuditLog[];
  recentAlerts: SecurityEvent[];
}

// =============================================================================
// STORAGE UPLOAD HELPERS (Magic Bytes + Compressão + Nome Aleatório)
// =============================================================================

export async function uploadPublicMediaFile(
  file: File,
  folder: 'animals' | 'litters' | 'gallery' | 'testimonials' | 'brand',
  allowVideo = false,
): Promise<{ storagePath: string; publicUrl: string; mimeType: string; sizeBytes: number; mediaType: 'image' | 'video' }> {
  const supabase = requireSupabaseClient();
  const validation = await validateMediaFile(file, allowVideo);
  if (!validation.valid || !validation.detectedMime || !validation.extension) {
    throw new Error(validation.error ?? 'Arquivo rejeitado na validação de segurança.');
  }

  let uploadBody: Blob = file;
  let finalMime = validation.detectedMime;
  let finalExt = validation.extension;
  const mediaType: 'image' | 'video' = finalMime.startsWith('video/') ? 'video' : 'image';

  if (mediaType === 'image') {
    const optimized = await optimizeImageForUpload(file);
    uploadBody = optimized.blob;
    finalMime = optimized.mime;
    finalExt = optimized.ext;
  }

  const storagePath = generateSafeStoragePath(folder, finalExt);

  const { error: uploadError } = await supabase.storage.from('public-media').upload(storagePath, uploadBody, {
    contentType: finalMime,
    cacheControl: '31536000',
    upsert: false,
  });

  if (uploadError) {
    throw new Error(toSafeUserError(uploadError, 'Falha ao enviar arquivo para o armazenamento em nuvem.'));
  }

  const { data: urlData } = supabase.storage.from('public-media').getPublicUrl(storagePath);

  return {
    storagePath,
    publicUrl: urlData.publicUrl,
    mimeType: finalMime,
    sizeBytes: uploadBody.size,
    mediaType,
  };
}

export async function deletePublicMediaPaths(paths: string[]): Promise<void> {
  const cleanPaths = paths.filter((p) => Boolean(p && !p.includes('..')));
  if (cleanPaths.length === 0) return;
  const supabase = requireSupabaseClient();
  await supabase.storage.from('public-media').remove(cleanPaths);
}

// =============================================================================
// DASHBOARD
// =============================================================================

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const supabase = requireSupabaseClient();
  const [animalsRes, logsRes, alertsRes, lgpdRes, contactsRes, reservationsRes] = await Promise.all([
    supabase.from('animals').select('category, availability, is_published, is_plantel'),
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(12),
    supabase.from('security_events').select('*').order('created_at', { ascending: false }).limit(8),
    supabase.from('lgpd_requests').select('id', { count: 'exact', head: true }).in('status', ['pendente', 'em_analise']),
    supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'novo'),
    supabase
      .from('puppy_reservations')
      .select('id', { count: 'exact', head: true })
      .in('status', ['nova', 'em_contato', 'aguardando_sinal']),
  ]);

  if (animalsRes.error) {
    throw new Error(toSafeUserError(animalsRes.error, 'Não foi possível carregar os indicadores do painel.'));
  }

  const animals = (animalsRes.data ?? []) as Array<{
    category: string;
    availability: string;
    is_published: boolean;
    is_plantel?: boolean;
  }>;

  const recentAlerts = (alertsRes.data ?? []) as SecurityEvent[];

  return {
    totalAnimals: animals.length,
    availablePuppies: animals.filter((a) => a.category === 'filhote' && a.availability === 'disponivel').length,
    availableAdults: animals.filter((a) => a.category === 'adulto' && a.availability === 'disponivel').length,
    plantelCount: animals.filter((a) => a.category === 'adulto' && a.is_plantel).length,
    reserved: animals.filter((a) => a.availability === 'reservado').length,
    sold: animals.filter((a) => a.availability === 'vendido').length,
    publishedListings: animals.filter((a) => a.is_published).length,
    pendingReservations: reservationsRes.error ? 0 : (reservationsRes.count ?? 0),
    pendingLgpdRequests: lgpdRes.count ?? 0,
    unreadContacts: contactsRes.count ?? 0,
    unresolvedAlerts: recentAlerts.filter((e) => !e.resolved).length,
    recentLogs: (logsRes.data ?? []) as AuditLog[],
    recentAlerts,
  };
}

// =============================================================================
// ANIMALS CRUD + MEDIA MANAGEMENT
// =============================================================================

export async function fetchAdminAnimals(): Promise<Animal[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('animals')
    .select(
      `
      *,
      media:animal_media(*),
      litter:litters!animals_litter_id_fkey(id, name, slug)
    `,
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao carregar animais cadastrados.'));
  }

  return ((data ?? []) as Animal[]).map((a) => ({
    ...a,
    media: [...(a.media ?? [])].sort((x, y) => {
      if (x.is_primary !== y.is_primary) return x.is_primary ? -1 : 1;
      return x.sort_order - y.sort_order;
    }),
  }));
}

export async function fetchAdminAnimalById(id: string): Promise<Animal | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('animals')
    .select('*, media:animal_media(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao carregar cadastro do animal.'));
  }
  if (!data) return null;

  const animal = data as Animal;
  return {
    ...animal,
    media: [...(animal.media ?? [])].sort((x, y) => x.sort_order - y.sort_order),
  };
}

export async function saveAnimal(
  payload: Omit<Animal, 'id' | 'created_at' | 'updated_at' | 'media' | 'litter' | 'sire' | 'dam'>,
  existingId?: string,
): Promise<Animal> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id ?? null;

  if (existingId) {
    const { data, error } = await supabase
      .from('animals')
      .update({ ...payload, updated_by: uid })
      .eq('id', existingId)
      .select('*')
      .single();

    if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar animal.'));
    return data as Animal;
  }

  const { data, error } = await supabase
    .from('animals')
    .insert({ ...payload, created_by: uid, updated_by: uid })
    .select('*')
    .single();

  if (error) throw new Error(toSafeUserError(error, 'Erro ao cadastrar animal.'));
  return data as Animal;
}

export async function updateAnimalQuickStatus(
  id: string,
  changes: Partial<{ availability: AnimalAvailability; is_published: boolean; is_featured: boolean }>,
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('animals')
    .update({ ...changes, updated_by: userRes.user?.id ?? null })
    .eq('id', id);

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível atualizar o status do animal.'));
  }
}

export async function deleteAnimal(animal: Animal): Promise<void> {
  const supabase = requireSupabaseClient();
  const paths = (animal.media ?? []).map((m) => m.storage_path);
  const { error } = await supabase.from('animals').delete().eq('id', animal.id);
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível excluir o animal.'));
  }
  await deletePublicMediaPaths(paths);
}

export async function addAnimalMedia(
  animalId: string,
  file: File,
  altText: string,
  sortOrder: number,
  isPrimary: boolean,
): Promise<AnimalMedia> {
  const supabase = requireSupabaseClient();
  const uploaded = await uploadPublicMediaFile(file, 'animals', true);
  const { data: userRes } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('animal_media')
    .insert({
      animal_id: animalId,
      storage_path: uploaded.storagePath,
      public_url: uploaded.publicUrl,
      media_type: uploaded.mediaType,
      mime_type: uploaded.mimeType,
      size_bytes: uploaded.sizeBytes,
      alt_text: altText,
      is_primary: isPrimary,
      sort_order: sortOrder,
      created_by: userRes.user?.id ?? null,
    })
    .select('*')
    .single();

  if (error) {
    await deletePublicMediaPaths([uploaded.storagePath]);
    throw new Error(toSafeUserError(error, 'Erro ao salvar registro de mídia.'));
  }

  return data as AnimalMedia;
}

export async function replaceAnimalMedia(existing: AnimalMedia, file: File): Promise<AnimalMedia> {
  const supabase = requireSupabaseClient();
  const uploaded = await uploadPublicMediaFile(file, 'animals', existing.media_type === 'video');

  const { data, error } = await supabase
    .from('animal_media')
    .update({
      storage_path: uploaded.storagePath,
      public_url: uploaded.publicUrl,
      media_type: uploaded.mediaType,
      mime_type: uploaded.mimeType,
      size_bytes: uploaded.sizeBytes,
    })
    .eq('id', existing.id)
    .select('*')
    .single();

  if (error) {
    await deletePublicMediaPaths([uploaded.storagePath]);
    throw new Error(toSafeUserError(error, 'Erro ao substituir fotografia.'));
  }

  // Remove o arquivo antigo do Storage com segurança
  await deletePublicMediaPaths([existing.storage_path]);
  return data as AnimalMedia;
}

export async function removeAnimalMedia(media: AnimalMedia): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('animal_media').delete().eq('id', media.id);
  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao remover fotografia.'));
  }
  await deletePublicMediaPaths([media.storage_path]);
}

export async function setPrimaryAnimalMedia(animalId: string, mediaId: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error: resetErr } = await supabase
    .from('animal_media')
    .update({ is_primary: false })
    .eq('animal_id', animalId);

  if (resetErr) throw new Error(toSafeUserError(resetErr, 'Erro ao redefinir foto principal.'));

  const { error: setErr } = await supabase
    .from('animal_media')
    .update({ is_primary: true })
    .eq('id', mediaId);

  if (setErr) throw new Error(toSafeUserError(setErr, 'Erro ao definir foto principal.'));
}

export async function reorderAnimalMedia(orderedIds: string[]): Promise<void> {
  const supabase = requireSupabaseClient();
  await Promise.all(
    orderedIds.map((id, idx) => supabase.from('animal_media').update({ sort_order: idx }).eq('id', id)),
  );
}

// =============================================================================
// LITTERS CRUD
// =============================================================================

export async function fetchAdminLitters(): Promise<Litter[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('litters')
    .select(
      `
      *,
      puppies:animals!animals_litter_id_fkey(id, name, slug, sex, availability, is_published)
    `,
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar ninhadas.'));
  return (data ?? []) as Litter[];
}

export async function saveLitter(
  payload: Omit<Litter, 'id' | 'created_at' | 'updated_at' | 'media' | 'puppies' | 'sire' | 'dam'>,
  existingId?: string,
): Promise<Litter> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id ?? null;

  if (existingId) {
    const { data, error } = await supabase
      .from('litters')
      .update({ ...payload, updated_by: uid })
      .eq('id', existingId)
      .select('*')
      .single();

    if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar ninhada.'));
    return data as Litter;
  }

  const { data, error } = await supabase
    .from('litters')
    .insert({ ...payload, created_by: uid, updated_by: uid })
    .select('*')
    .single();

  if (error) throw new Error(toSafeUserError(error, 'Erro ao cadastrar ninhada.'));
  return data as Litter;
}

export async function deleteLitter(litter: Litter): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('litters').delete().eq('id', litter.id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao excluir ninhada.'));
  if (litter.cover_storage_path) {
    await deletePublicMediaPaths([litter.cover_storage_path]);
  }
}

// =============================================================================
// GALLERY CRUD
// =============================================================================

export async function fetchAdminGallery(): Promise<GalleryItem[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('gallery_items')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar galeria.'));
  return (data ?? []) as GalleryItem[];
}

export async function createGalleryItem(input: {
  file: File;
  category: GalleryCategory;
  title: string;
  caption?: string;
  altText: string;
  isPublished: boolean;
}): Promise<GalleryItem> {
  const supabase = requireSupabaseClient();
  const uploaded = await uploadPublicMediaFile(input.file, 'gallery', false);
  const { data: userRes } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('gallery_items')
    .insert({
      category: input.category,
      title: input.title,
      caption: input.caption || null,
      alt_text: input.altText,
      storage_path: uploaded.storagePath,
      public_url: uploaded.publicUrl,
      mime_type: uploaded.mimeType,
      size_bytes: uploaded.sizeBytes,
      is_published: input.isPublished,
      created_by: userRes.user?.id ?? null,
    })
    .select('*')
    .single();

  if (error) {
    await deletePublicMediaPaths([uploaded.storagePath]);
    throw new Error(toSafeUserError(error, 'Erro ao salvar imagem na galeria.'));
  }
  return data as GalleryItem;
}

export async function toggleGalleryItemPublish(id: string, isPublished: boolean): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('gallery_items').update({ is_published: isPublished }).eq('id', id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar publicação da imagem.'));
}

export async function deleteGalleryItem(item: GalleryItem): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('gallery_items').delete().eq('id', item.id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao excluir imagem da galeria.'));
  await deletePublicMediaPaths([item.storage_path]);
}

// =============================================================================
// TESTIMONIALS CRUD
// =============================================================================

export async function fetchAdminTestimonials(): Promise<Testimonial[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar depoimentos.'));
  return (data ?? []) as Testimonial[];
}

export async function saveTestimonial(
  payload: Omit<Testimonial, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<Testimonial> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();

  if (existingId) {
    const { data, error } = await supabase
      .from('testimonials')
      .update(payload)
      .eq('id', existingId)
      .select('*')
      .single();
    if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar depoimento.'));
    return data as Testimonial;
  }

  const { data, error } = await supabase
    .from('testimonials')
    .insert({ ...payload, created_by: userRes.user?.id ?? null })
    .select('*')
    .single();
  if (error) throw new Error(toSafeUserError(error, 'Erro ao cadastrar depoimento.'));
  return data as Testimonial;
}

export async function deleteTestimonial(item: Testimonial): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('testimonials').delete().eq('id', item.id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao excluir depoimento.'));
  if (item.photo_storage_path) {
    await deletePublicMediaPaths([item.photo_storage_path]);
  }
}

// =============================================================================
// SITE SETTINGS / INSTITUTIONAL CONTENT
// =============================================================================

export async function updateSiteSettings(changes: Partial<SiteSettings>): Promise<SiteSettings> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('public_site_settings')
    .update({ ...changes, updated_by: userRes.user?.id ?? null })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) throw new Error(toSafeUserError(error, 'Erro ao salvar configurações institucionais.'));
  return data as SiteSettings;
}

// =============================================================================
// CONTACTS & LGPD REQUESTS
// =============================================================================

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar mensagens de contato.'));
  return (data ?? []) as ContactMessage[];
}

export async function updateContactMessageStatus(
  id: string,
  status: ContactMessage['status'],
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar status da mensagem.'));
}

export async function anonymizeContactMessage(id: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('anonymize_contact_message', { p_message_id: id });
  if (error) throw new Error(toSafeUserError(error, 'Erro ao anonimizar dados de contato.'));
}

export async function purgeExpiredContacts(): Promise<number> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('purge_expired_contact_messages');
  if (error) throw new Error(toSafeUserError(error, 'Erro ao executar expurgo de retenção LGPD.'));
  return Number(data ?? 0);
}

export async function fetchLgpdRequests(): Promise<LgpdRequest[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('lgpd_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar solicitações LGPD.'));
  return (data ?? []) as LgpdRequest[];
}

export async function updateLgpdRequest(
  id: string,
  payload: { status: LgpdRequestStatus; identity_verified: boolean; admin_response: string },
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('lgpd_requests')
    .update({
      ...payload,
      handled_by: userRes.user?.id ?? null,
      responded_at: payload.status === 'atendida' || payload.status === 'recusada' ? new Date().toISOString() : null,
    })
    .eq('id', id);

  if (error) throw new Error(toSafeUserError(error, 'Erro ao atualizar solicitação LGPD.'));
}

// =============================================================================
// AUDIT LOGS & SECURITY MONITORING
// =============================================================================

export async function fetchAuditLogs(limit = 100): Promise<AuditLog[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar logs de auditoria.'));
  return (data ?? []) as AuditLog[];
}

export async function fetchSecurityEvents(limit = 100): Promise<SecurityEvent[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('security_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar eventos de segurança.'));
  return (data ?? []) as SecurityEvent[];
}

export async function resolveSecurityEvent(id: number): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('security_events')
    .update({
      resolved: true,
      resolved_by: userRes.user?.id ?? null,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw new Error(toSafeUserError(error, 'Erro ao marcar alerta como resolvido.'));
}

// =============================================================================
// ADMIN USERS (Super-Admin only via RLS + Edge Function admin-users)
// =============================================================================

export async function fetchAdminUsers(): Promise<AdminProfile[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('admin_profiles')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(toSafeUserError(error, 'Erro ao carregar usuários administrativos.'));
  return (data ?? []) as AdminProfile[];
}

export async function inviteAdminUser(payload: {
  email: string;
  displayName: string;
  role: AdminRole;
}): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action: 'invite_admin', ...payload },
  });
  if (error || data?.error) {
    throw new Error(data?.error ?? toSafeUserError(error, 'Não foi possível convidar o administrador.'));
  }
}

export async function updateAdminUserRole(payload: {
  targetUserId: string;
  role: AdminRole;
  isActive: boolean;
  mfaEnforced: boolean;
}): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action: 'update_role', ...payload },
  });
  if (error || data?.error) {
    throw new Error(data?.error ?? toSafeUserError(error, 'Não foi possível atualizar permissões.'));
  }
}

export async function revokeAdminUserSessions(targetUserId: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action: 'revoke_sessions', targetUserId },
  });
  if (error || data?.error) {
    throw new Error(data?.error ?? toSafeUserError(error, 'Não foi possível revogar as sessões.'));
  }
}

// =============================================================================
// RESERVATIONS MANAGEMENT (Painel de Reservas no /admin)
// =============================================================================

export async function fetchAdminReservations(): Promise<PuppyReservation[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('puppy_reservations')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao carregar reservas de filhotes.'));
  }
  return (data ?? []) as PuppyReservation[];
}

export async function updateReservation(
  id: string,
  payload: { status: ReservationStatus; admin_notes?: string | null },
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('puppy_reservations')
    .update({
      ...payload,
      handled_by: userRes.user?.id ?? null,
    })
    .eq('id', id);

  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao atualizar reserva.'));
  }
}

export async function createPrivateDocumentSignedUrl(storagePath: string): Promise<string> {
  if (!storagePath || storagePath.includes('..')) {
    throw new Error('Caminho de documento inválido.');
  }
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.storage
    .from('private-documents')
    .createSignedUrl(storagePath, 300);

  if (error || !data?.signedUrl) {
    throw new Error(toSafeUserError(error, 'Não foi possível gerar link temporário para este documento.'));
  }
  return data.signedUrl;
}

export async function deletePrivateDocumentPaths(paths: Array<string | null | undefined>): Promise<void> {
  const cleanPaths = paths.filter((p): p is string => Boolean(p && !p.includes('..')));
  if (cleanPaths.length === 0) return;
  const supabase = requireSupabaseClient();
  await supabase.storage.from('private-documents').remove(cleanPaths);
}

export async function anonymizeReservation(reservation: PuppyReservation): Promise<void> {
  const supabase = requireSupabaseClient();
  await deletePrivateDocumentPaths([
    reservation.id_document_storage_path,
    reservation.residence_proof_storage_path,
  ]);
  const { error } = await supabase.rpc('anonymize_reservation', { p_reservation_id: reservation.id });
  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao anonimizar reserva (LGPD).'));
  }
}

export async function deleteReservation(reservation: PuppyReservation): Promise<void> {
  const supabase = requireSupabaseClient();
  await deletePrivateDocumentPaths([
    reservation.id_document_storage_path,
    reservation.residence_proof_storage_path,
  ]);
  const { error } = await supabase.from('puppy_reservations').delete().eq('id', reservation.id);
  if (error) {
    throw new Error(toSafeUserError(error, 'Erro ao excluir reserva.'));
  }
}
