import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/config/env';
import { fetchMfaStatus, fetchMyAdminProfile, logoutAdmin, type MfaStatus } from '@/services/authService';
import { getSupabaseClient } from '@/services/supabaseClient';
import type { AdminProfile } from '@/types/domain';

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  profile: AdminProfile | null;
  mfa: MfaStatus | null;
  isConfigured: boolean;
  needsMfaEnrollment: boolean;
  needsMfaVerification: boolean;
  isAdminAuthorized: boolean;
  refreshAuth: () => Promise<void>;
  signOut: (scope?: 'local' | 'global') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [mfa, setMfa] = useState<MfaStatus | null>(null);

  const loadSessionAndProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      const activeSession = data.session;
      setSession(activeSession);

      if (!activeSession) {
        setProfile(null);
        setMfa(null);
        return;
      }

      const [myProfile, mfaStatus] = await Promise.all([fetchMyAdminProfile(), fetchMfaStatus()]);
      setProfile(myProfile);
      setMfa(mfaStatus);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!configured) return;
    void loadSessionAndProfile();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setMfa(null);
        setLoading(false);
      } else {
        void loadSessionAndProfile();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [configured, loadSessionAndProfile]);

  const signOut = useCallback(async (scope: 'local' | 'global' = 'local') => {
    if (configured) {
      await logoutAdmin(scope);
    }
    setSession(null);
    setProfile(null);
    setMfa(null);
  }, [configured]);

  const hasActiveProfile = Boolean(session && profile && profile.is_active);
  const hasVerifiedTotp = (mfa?.verifiedTotpFactors.length ?? 0) > 0;
  const isAal2 = mfa?.currentLevel === 'aal2';

  const needsMfaEnrollment = Boolean(hasActiveProfile && profile?.mfa_enforced && !hasVerifiedTotp);
  const needsMfaVerification = Boolean(hasActiveProfile && profile?.mfa_enforced && hasVerifiedTotp && !isAal2);
  const isAdminAuthorized = Boolean(
    hasActiveProfile && (!profile?.mfa_enforced || isAal2),
  );

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        profile,
        mfa,
        isConfigured: configured,
        needsMfaEnrollment,
        needsMfaVerification,
        isAdminAuthorized,
        refreshAuth: loadSessionAndProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  return ctx;
}
