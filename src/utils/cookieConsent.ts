import type { CookiePreferences } from '@/types/domain';

const STORAGE_KEY = 'pbk_cookie_preferences_v1';
export const COOKIE_POLICY_VERSION = '2026.1';

export function readCookiePreferences(): CookiePreferences | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (parsed.essential !== true || typeof parsed.analytics !== 'boolean' || typeof parsed.preferences !== 'boolean') {
      return null;
    }
    return {
      essential: true,
      analytics: parsed.analytics,
      preferences: parsed.preferences,
      decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : new Date().toISOString(),
      policyVersion: typeof parsed.policyVersion === 'string' ? parsed.policyVersion : COOKIE_POLICY_VERSION,
    };
  } catch {
    return null;
  }
}

export function saveCookiePreferences(opts: { analytics: boolean; preferences: boolean }): CookiePreferences {
  const payload: CookiePreferences = {
    essential: true,
    analytics: opts.analytics,
    preferences: opts.preferences,
    decidedAt: new Date().toISOString(),
    policyVersion: COOKIE_POLICY_VERSION,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Fallback silencioso se storage estiver indisponível
  }
  return payload;
}

export function clearCookiePreferences(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}
