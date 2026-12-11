import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SITE_SETTINGS, isSupabaseConfigured } from '@/config/env';
import { fetchSiteSettings } from '@/services/publicApi';
import type { CookiePreferences, SiteSettings } from '@/types/domain';
import { readCookiePreferences, saveCookiePreferences } from '@/utils/cookieConsent';

interface SiteContextValue {
  settings: SiteSettings;
  loadingSettings: boolean;
  isBackendConfigured: boolean;
  refreshSettings: () => Promise<void>;
  cookiePrefs: CookiePreferences | null;
  cookieModalOpen: boolean;
  openCookieModal: () => void;
  closeCookieModal: () => void;
  updateCookiePrefs: (opts: { analytics: boolean; preferences: boolean }) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const isBackendConfigured = isSupabaseConfigured();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(isBackendConfigured);
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences | null>(() => readCookiePreferences());
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  const refreshSettings = useCallback(async () => {
    if (!isBackendConfigured) {
      setSettings(DEFAULT_SITE_SETTINGS);
      setLoadingSettings(false);
      return;
    }
    setLoadingSettings(true);
    try {
      const data = await fetchSiteSettings();
      setSettings(data);
    } finally {
      setLoadingSettings(false);
    }
  }, [isBackendConfigured]);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const updateCookiePrefs = useCallback((opts: { analytics: boolean; preferences: boolean }) => {
    const saved = saveCookiePreferences(opts);
    setCookiePrefs(saved);
    setCookieModalOpen(false);
  }, []);

  return (
    <SiteContext.Provider
      value={{
        settings,
        loadingSettings,
        isBackendConfigured,
        refreshSettings,
        cookiePrefs,
        cookieModalOpen,
        openCookieModal: () => setCookieModalOpen(true),
        closeCookieModal: () => setCookieModalOpen(false),
        updateCookiePrefs,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite deve ser utilizado dentro de SiteProvider.');
  return ctx;
}
