import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { buildStaticBootstrap } from '../data/jalsaContent';
import { BootstrapPayload, YouTubeChannelSource, YouTubeVideoEntry } from '../types/platform';

interface PlatformContextValue {
  data: BootstrapPayload;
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

const KNOWN_LANG_CODES = ['en', 'lg', 'sw', 'ar'];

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
  const [youtubeOverride, setYoutubeOverride] = useState<{
    channel: YouTubeChannelSource;
    recordedVideos: YouTubeVideoEntry[];
  } | null>(null);

  const fetchYouTubeFeed = useCallback(async () => {
    try {
      const res = await fetch('/api/youtube');
      if (!res.ok) return;
      const json = await res.json();
      if (json?.channel) {
        setYoutubeOverride({
          channel: json.channel,
          recordedVideos: Array.isArray(json.recordedVideos) ? json.recordedVideos : [],
        });
      }
    } catch {
      // Non-blocking: static Hill TV defaults remain active
    }
  }, []);

  useEffect(() => {
    fetchYouTubeFeed();
  }, [fetchYouTubeFeed]);

  const baseData = buildStaticBootstrap(lang);
  const data: BootstrapPayload = youtubeOverride
    ? {
        ...baseData,
        youtubeChannel: youtubeOverride.channel,
        recentRecordedVideos: youtubeOverride.recordedVideos,
      }
    : baseData;

  // Apply RTL/LTR direction on document
  useEffect(() => {
    const activeLang = data.languages.find((l) => l.code === lang);
    const dir = activeLang?.direction || (lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [data.languages, lang]);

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
      const fullUrl =
        lang !== 'en'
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
      const search = window.location.search;
      const target =
        code === 'en'
          ? `${currentPath}${search}`
          : `/${code}${currentPath === '/' ? '' : currentPath}${search}`;
      window.history.pushState({}, '', target || '/');
    },
    [currentPath]
  );

  const t = useCallback(
    (key: string, fallback: string) => {
      return data.translations[key] || fallback;
    },
    [data.translations]
  );

  return (
    <PlatformContext.Provider
      value={{
        data,
        loading: false,
        error: null,
        currentPath,
        lang,
        editionSlug,
        navigate,
        setLanguage,
        setEditionSlug,
        refreshBootstrap: fetchYouTubeFeed,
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
