import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { BootstrapPayload } from '../types/platform';

interface PlatformContextValue {
  data: BootstrapPayload | null;
  loading: boolean;
  error: string | null;
  currentPath: string;
  lang: string;
  editionSlug: string;
  navigate: (path: string) => void;
  setLanguage: (code: string) => void;
  setEditionSlug: (slug: string) => void;
  refreshBootstrap: () => Promise<void>;
  t: (key: string, fallback: string) => string;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const KNOWN_LANG_CODES = ['en', 'lg', 'sw', 'ar', 'fr', 'ur'];

function parseRoute(pathname: string): { langPrefix: string | null; cleanPath: string } {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length > 0 && KNOWN_LANG_CODES.includes(parts[0])) {
    const rest = '/' + parts.slice(1).join('/');
    return { langPrefix: parts[0], cleanPath: rest === '/' ? '/' : rest };
  }
  return { langPrefix: null, cleanPath: pathname || '/' };
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const initialParsed = parseRoute(window.location.pathname);
  const [lang, setLangState] = useState<string>(initialParsed.langPrefix || 'en');
  const [currentPath, setCurrentPath] = useState<string>(initialParsed.cleanPath);
  const [editionSlug, setEditionSlug] = useState<string>('2027');
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadBootstrap = useCallback(async (edSlug: string, langCode: string) => {
    try {
      setError(null);
      const res = await fetch(
        `/api/public/bootstrap?edition=${encodeURIComponent(edSlug)}&lang=${encodeURIComponent(langCode)}`
      );
      if (!res.ok) throw new Error('Failed to load event information');
      const json: BootstrapPayload = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap(editionSlug, lang);
  }, [editionSlug, lang, loadBootstrap]);

  // Apply RTL/LTR direction on document
  useEffect(() => {
    const activeLang = data?.languages.find((l) => l.code === lang);
    const dir = activeLang?.direction || (lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [data, lang]);

  useEffect(() => {
    const handlePop = () => {
      const parsed = parseRoute(window.location.pathname);
      if (parsed.langPrefix) setLangState(parsed.langPrefix);
      setCurrentPath(parsed.cleanPath);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback(
    (targetPath: string) => {
      const [rawPath, search] = targetPath.split('?');
      const normalized = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
      const isAdmin = normalized.startsWith('/admin');
      const fullUrl =
        !isAdmin && lang !== 'en'
          ? `/${lang}${normalized === '/' ? '' : normalized}${search ? `?${search}` : ''}`
          : `${normalized}${search ? `?${search}` : ''}`;

      window.history.pushState({}, '', fullUrl || '/');
      setCurrentPath(normalized);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang]
  );

  const setLanguage = useCallback(
    (code: string) => {
      setLangState(code);
      const isAdmin = currentPath.startsWith('/admin');
      if (!isAdmin) {
        const search = window.location.search;
        const target =
          code === 'en'
            ? `${currentPath}${search}`
            : `/${code}${currentPath === '/' ? '' : currentPath}${search}`;
        window.history.pushState({}, '', target || '/');
      }
    },
    [currentPath]
  );

  const t = useCallback(
    (key: string, fallback: string) => {
      if (!data?.translations) return fallback;
      return data.translations[key] || fallback;
    },
    [data]
  );

  return (
    <PlatformContext.Provider
      value={{
        data,
        loading,
        error,
        currentPath,
        lang,
        editionSlug,
        navigate,
        setLanguage,
        setEditionSlug,
        refreshBootstrap: () => loadBootstrap(editionSlug, lang),
        t,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}
