import React, { useState } from 'react';
import { Globe, Menu, X, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePlatform } from '../context/PlatformContext';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const { data, currentPath, lang, navigate, setLanguage, t } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const banner = data?.bannerAnnouncement;
  const branding = data?.settings?.site_branding;
  const languages = data?.languages || [];

  const primaryLinks = [
    { path: '/', label: t('nav.home', 'Home') },
    { path: '/about', label: t('nav.about', 'About Jalsa') },
    { path: '/programme', label: t('nav.programme', 'Programme') },
    { path: '/gallery', label: t('nav.gallery', 'Gallery') },
    { path: '/live', label: t('nav.livestream', 'Live Streaming') },
    { path: '/news', label: t('nav.news', 'News') },
    { path: '/contact', label: t('nav.contact', 'Contact') },
  ];

  const secondaryLinks = [
    { path: '/speakers', label: 'Speakers & Guests' },
    { path: '/venue', label: 'Venue & Directions' },
    { path: '/volunteer', label: 'Volunteer Registration' },
    { path: '/admin', label: 'Administration' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setMoreOpen(false);
    navigate(path);
  };

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Slim Admin-Editable Announcement Bar */}
      {banner && !bannerDismissed && (
        <div className="bg-[#063C30] text-[#F7F4EA] border-b border-[#C5A24F]/30 px-4 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 truncate">
              <span className="font-medium text-[#C5A24F] shrink-0">{banner.title}:</span>
              <span className="truncate text-[#F7F4EA]/90">{banner.message}</span>
              {banner.linkUrl && (
                <button
                  onClick={() => handleNav(banner.linkUrl!)}
                  className="underline underline-offset-2 text-[#C5A24F] hover:text-white shrink-0 font-medium cursor-pointer"
                >
                  {banner.linkLabel || 'Learn more'}
                </button>
              )}
            </div>
            <button
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-[#F7F4EA]/70 hover:text-white p-0.5 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Navigation Header */}
      <header className="bg-[#F7F4EA]/95 backdrop-blur-md border-b border-[#063C30]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => handleNav('/')}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#0B5944] rounded-md cursor-pointer"
          >
            <BrandMark
              logoUrl={branding?.officialLogoUrl}
              label={branding?.platformName || 'Jalsa Salana Uganda'}
            />
          </button>

          {/* Desktop Links */}
          <nav className="hidden xl:flex items-center gap-5" aria-label="Primary navigation">
            {primaryLinks.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#063C30] border-[#C5A24F]'
                      : 'text-[#172A26]/80 border-transparent hover:text-[#063C30] hover:border-[#C5A24F]/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <div className="relative">
              <button
                onClick={() => setMoreOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#172A26]/80 hover:text-[#063C30] whitespace-nowrap shrink-0 py-1 cursor-pointer"
                aria-expanded={moreOpen}
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {moreOpen && (
                <div
                  onMouseLeave={() => setMoreOpen(false)}
                  className="absolute right-0 mt-2 w-52 bg-white border border-[#063C30]/12 rounded-xl shadow-lg py-1.5 z-50"
                >
                  {secondaryLinks.map((sub) => (
                    <button
                      key={sub.path}
                      onClick={() => handleNav(sub.path)}
                      className="w-full text-left px-4 py-2 text-sm text-[#172A26] hover:bg-[#E7EEE8] hover:text-[#063C30] transition-colors cursor-pointer"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Actions: Language Selector + Register CTA + Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {languages.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 border border-[#063C30]/15 bg-white rounded-lg px-2.5 py-1.5">
                <Globe className="w-3.5 h-3.5 text-[#0B5944]" aria-hidden="true" />
                <label htmlFor="lang-select" className="sr-only">
                  Language
                </label>
                <select
                  id="lang-select"
                  value={lang}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="text-xs font-medium text-[#063C30] bg-transparent focus:outline-none cursor-pointer"
                >
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              onClick={() => handleNav('/registration')}
              className="px-4 py-2 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-xs sm:text-sm font-semibold rounded-lg border border-[#C5A24F]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('cta.registerNow', 'Register Now')}
            </button>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="xl:hidden p-2 rounded-lg border border-[#063C30]/15 bg-white text-[#063C30] hover:bg-[#E7EEE8] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="xl:hidden bg-white border-t border-[#063C30]/12 px-4 py-4 max-h-[80vh] overflow-y-auto shadow-lg"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {[...primaryLinks, { path: '/registration', label: t('nav.registration', 'Registration') }, ...secondaryLinks].map(
                  (item) => (
                    <button
                      key={item.path}
                      onClick={() => handleNav(item.path)}
                      className={`text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        currentPath === item.path
                          ? 'bg-[#063C30] text-[#F7F4EA]'
                          : 'text-[#172A26] hover:bg-[#E7EEE8]'
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                )}
              </div>

              {languages.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#063C30]/10 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#172A26]/70">Language</span>
                  <div className="flex flex-wrap gap-1.5">
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => {
                          setLanguage(l.code);
                          setMobileOpen(false);
                        }}
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                          lang === l.code
                            ? 'bg-[#063C30] text-[#F7F4EA] border-[#063C30]'
                            : 'bg-[#F7F4EA] text-[#172A26] border-[#063C30]/15'
                        }`}
                      >
                        {l.nativeName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
