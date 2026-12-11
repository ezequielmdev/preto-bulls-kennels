import { requireSupabaseClient } from '@/services/supabaseClient';
import type { AdminProfile } from '@/types/domain';
import { toSafeUserError } from '@/utils/security';

export interface MfaStatus {
  currentLevel: 'aal1' | 'aal2' | null;
  nextLevel: 'aal1' | 'aal2' | null;
  verifiedTotpFactors: Array<{ id: string; friendly_name?: string; created_at: string }>;
}

async function invokeAuthGuard(body: Record<string, unknown>, authToken?: string) {
  const supabase = requireSupabaseClient();
  try {
    const headers = authToken ? { Authorization: `Bearer ${authToken}` } : undefined;
    return await supabase.functions.invoke('auth-guard', { body, headers });
  } catch {
    // Se a Edge Function ainda não estiver implantada no ambiente, não quebra o fluxo nativo do Supabase Auth
    return { data: null, error: null };
  }
}

export async function loginAdmin(email: string, password: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();

  const preCheck = await invokeAuthGuard({ action: 'check', email: normalizedEmail });
  if (preCheck.data?.allowed === false) {
    throw new Error(
      preCheck.data.error ??
        'Acesso temporariamente bloqueado por excesso de tentativas. Aguarde alguns minutos.',
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error || !data.session) {
    await invokeAuthGuard({ action: 'record_failure', email: normalizedEmail });
    throw new Error('E-mail ou senha inválidos, ou acesso administrativo não autorizado.');
  }

  // Confirma que o usuário possui perfil administrativo ativo
  const { data: profileRows, error: profErr } = await supabase.rpc('get_my_admin_profile');
  const profile = Array.isArray(profileRows) ? profileRows[0] : profileRows;

  if (profErr || !profile || !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error('Esta conta não possui permissão ativa para acessar o painel administrativo.');
  }

  await invokeAuthGuard({ action: 'clear', email: normalizedEmail }, data.session.access_token);
  await supabase.rpc('log_admin_auth_event', {
    p_action: 'LOGIN',
    p_summary: 'Autenticação administrativa realizada',
  });
}

export async function logoutAdmin(scope: 'local' | 'global' = 'local'): Promise<void> {
  const supabase = requireSupabaseClient();
  try {
    await supabase.rpc('log_admin_auth_event', {
      p_action: 'LOGOUT',
      p_summary:
        scope === 'global'
          ? 'Encerramento global de todas as sessões administrativas'
          : 'Logout administrativo realizado',
    });
  } catch {
    // Continua o encerramento de sessão mesmo se a sessão já tiver expirado
  }
  await supabase.auth.signOut({ scope });
}

export async function requestPasswordRecovery(email: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const redirectTo = `${window.location.origin}${window.location.pathname.replace(/\/admin.*/, '')}/admin/redefinir-senha`.replace(
    /([^:]\/)\/+/g,
    '$1',
  );

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível solicitar a recuperação de senha.'));
  }
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível atualizar a senha.'));
  }
  try {
    await supabase.rpc('log_admin_auth_event', {
      p_action: 'PASSWORD_UPDATED',
      p_summary: 'Senha administrativa atualizada',
    });
  } catch {
    // noop
  }
}

export async function fetchMyAdminProfile(): Promise<AdminProfile | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('get_my_admin_profile');
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as AdminProfile) ?? null;
}

export async function fetchMfaStatus(): Promise<MfaStatus> {
  const supabase = requireSupabaseClient();
  const [{ data: aalData }, { data: factorsData }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const verifiedTotpFactors = (factorsData?.totp ?? [])
    .filter((f) => f.status === 'verified')
    .map((f) => ({
      id: f.id,
      friendly_name: f.friendly_name,
      created_at: f.created_at,
    }));

  return {
    currentLevel: (aalData?.currentLevel as 'aal1' | 'aal2' | null) ?? null,
    nextLevel: (aalData?.nextLevel as 'aal1' | 'aal2' | null) ?? null,
    verifiedTotpFactors,
  };
}

export async function enrollTotpMfa(friendlyName = 'Autenticador Preto Bulls') {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });
  if (error || !data) {
    throw new Error(toSafeUserError(error, 'Não foi possível iniciar o cadastro de MFA.'));
  }
  return data;
}

export async function verifyTotpMfa(factorId: string, code: string, isEnrollment = false): Promise<void> {
  const supabase = requireSupabaseClient();
  const cleanCode = code.replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw new Error('Informe o código de 6 dígitos do aplicativo autenticador.');
  }

  const { data: challenge, error: challengeErr } = await supabase.auth.mfa.challenge({ factorId });
  if (challengeErr || !challenge) {
    throw new Error(toSafeUserError(challengeErr, 'Falha ao iniciar validação MFA.'));
  }

  const { error: verifyErr } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code: cleanCode,
  });

  if (verifyErr) {
    throw new Error('Código MFA inválido ou expirado. Tente novamente.');
  }

  await supabase.rpc('log_admin_auth_event', {
    p_action: isEnrollment ? 'MFA_ENROLLED' : 'MFA_VERIFIED',
    p_summary: isEnrollment
      ? 'Autenticação multifator (TOTP) ativada na conta administrativa'
      : 'Verificação MFA (AAL2) concluída com sucesso',
  });
}

export async function unenrollTotpMfa(factorId: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível remover o fator MFA.'));
  }
  await supabase.rpc('log_admin_auth_event', {
    p_action: 'MFA_REMOVED',
    p_summary: 'Fator MFA TOTP removido pelo usuário administrativo',
  });
}
