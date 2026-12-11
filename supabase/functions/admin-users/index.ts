import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import {
  buildCorsHeaders,
  createServiceClient,
  isOriginAllowed,
  jsonResponse,
  sanitizePlainText,
} from '../_shared/security.ts';

const VALID_ROLES = new Set(['super_admin', 'admin', 'editor']);

/**
 * Edge Function admin-users:
 * Exclusiva para Superadministradores autenticados com MFA (AAL2).
 * Permite:
 *  - invite_admin: provisiona um novo administrador sem abrir cadastro público
 *  - update_role: altera função RBAC / status ativo / exigência de MFA
 *  - revoke_sessions: revoga sessões ativas de um usuário administrativo
 */
Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido.' }, 405, corsHeaders);
  }
  if (!isOriginAllowed(req)) {
    return jsonResponse({ error: 'Origem não autorizada.' }, 403, corsHeaders);
  }

  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Autenticação obrigatória.' }, 401, corsHeaders);
    }

    const url = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerAuth, error: authErr } = await userClient.auth.getUser();
    if (authErr || !callerAuth.user) {
      return jsonResponse({ error: 'Sessão inválida ou expirada.' }, 401, corsHeaders);
    }

    const { data: aalData } = await userClient.auth.mfa.getAuthenticatorAssuranceLevel();
    const service = createServiceClient();

    const { data: callerProfile } = await service
      .from('admin_profiles')
      .select('id, email, role, is_active, mfa_enforced')
      .eq('id', callerAuth.user.id)
      .maybeSingle();

    if (!callerProfile || !callerProfile.is_active || callerProfile.role !== 'super_admin') {
      await service.from('security_events').insert({
        event_type: 'unauthorized_admin_users_call',
        severity: 'high',
        source: 'admin-users',
        details: { caller_id: callerAuth.user.id },
      });
      return jsonResponse({ error: 'Acesso restrito a Superadministradores.' }, 403, corsHeaders);
    }

    if (callerProfile.mfa_enforced && aalData?.currentLevel !== 'aal2') {
      return jsonResponse(
        { error: 'Autenticação multifator (MFA) obrigatória para esta operação.' },
        403,
        corsHeaders,
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = sanitizePlainText(body.action, 40);

    if (action === 'invite_admin') {
      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const displayName = sanitizePlainText(body.displayName, 120);
      const role = sanitizePlainText(body.role, 30);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || displayName.length < 2 || !VALID_ROLES.has(role)) {
        return jsonResponse({ error: 'Dados de provisionamento inválidos.' }, 400, corsHeaders);
      }

      const redirectTo = Deno.env.get('ADMIN_RESET_REDIRECT_URL') ?? undefined;
      const { data: invited, error: inviteErr } = await service.auth.admin.inviteUserByEmail(email, {
        redirectTo,
      });

      if (inviteErr || !invited.user) {
        return jsonResponse({ error: 'Não foi possível enviar o convite administrativo.' }, 400, corsHeaders);
      }

      const { error: profileErr } = await service.from('admin_profiles').upsert({
        id: invited.user.id,
        email,
        display_name: displayName,
        role,
        is_active: true,
        mfa_enforced: true,
      });

      if (profileErr) {
        return jsonResponse({ error: 'Convite criado, mas falha ao gravar perfil RBAC.' }, 500, corsHeaders);
      }

      await service.from('audit_logs').insert({
        actor_id: callerProfile.id,
        actor_email: callerProfile.email,
        actor_role: callerProfile.role,
        action: 'ADMIN_INVITED',
        entity_type: 'admin_profiles',
        entity_id: invited.user.id,
        summary: `Convite administrativo enviado (${role})`,
        changed_fields: { role },
      });

      return jsonResponse({ ok: true, userId: invited.user.id }, 201, corsHeaders);
    }

    if (action === 'update_role') {
      const targetUserId = sanitizePlainText(body.targetUserId, 64);
      const role = sanitizePlainText(body.role, 30);
      const isActive = typeof body.isActive === 'boolean' ? body.isActive : true;
      const mfaEnforced = typeof body.mfaEnforced === 'boolean' ? body.mfaEnforced : true;

      if (!targetUserId || !VALID_ROLES.has(role)) {
        return jsonResponse({ error: 'Parâmetros inválidos.' }, 400, corsHeaders);
      }
      if (targetUserId === callerProfile.id && (!isActive || role !== 'super_admin')) {
        return jsonResponse(
          { error: 'Não é permitido remover seu próprio acesso de Superadministrador.' },
          400,
          corsHeaders,
        );
      }

      const { error: updErr } = await service
        .from('admin_profiles')
        .update({ role, is_active: isActive, mfa_enforced: mfaEnforced })
        .eq('id', targetUserId);

      if (updErr) {
        return jsonResponse({ error: 'Falha ao atualizar permissões.' }, 500, corsHeaders);
      }

      if (!isActive) {
        await service.auth.admin.signOut(targetUserId, 'global');
      }

      await service.from('audit_logs').insert({
        actor_id: callerProfile.id,
        actor_email: callerProfile.email,
        actor_role: callerProfile.role,
        action: 'ADMIN_ROLE_UPDATED',
        entity_type: 'admin_profiles',
        entity_id: targetUserId,
        summary: `Permissões atualizadas para ${role} (ativo=${isActive})`,
        changed_fields: { role, is_active: isActive, mfa_enforced: mfaEnforced },
      });

      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    if (action === 'revoke_sessions') {
      const targetUserId = sanitizePlainText(body.targetUserId, 64);
      if (!targetUserId) {
        return jsonResponse({ error: 'Usuário alvo obrigatório.' }, 400, corsHeaders);
      }

      const { error: signOutErr } = await service.auth.admin.signOut(targetUserId, 'global');
      if (signOutErr) {
        return jsonResponse({ error: 'Não foi possível revogar as sessões do usuário.' }, 500, corsHeaders);
      }

      await service.from('audit_logs').insert({
        actor_id: callerProfile.id,
        actor_email: callerProfile.email,
        actor_role: callerProfile.role,
        action: 'ADMIN_SESSIONS_REVOKED',
        entity_type: 'auth_session',
        entity_id: targetUserId,
        summary: 'Sessões administrativas revogadas globalmente',
      });

      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Ação não suportada.' }, 400, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Erro ao processar operação administrativa.' }, 400, corsHeaders);
  }
});
