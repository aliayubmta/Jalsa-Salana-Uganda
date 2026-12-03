import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { BrandMark } from './BrandMark';

export function Footer() {
  const { data, lang, setLanguage, navigate } = usePlatform();
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const branding = data.settings.site_branding;
  const contact = data.settings.contact_info;
  const languages = data.languages;

  const socialEntries = [
    { label: 'YouTube (Hill TV)', url: contact?.socialLinks?.youtube },
    { label: 'Instagram (@JalsaUganda)', url: contact?.socialLinks?.instagram },
    { label: 'TikTok (@JalsaUganda)', url: contact?.socialLinks?.tiktok },
    { label: 'X (@JalsaUganda)', url: contact?.socialLinks?.x },
    { label: 'Facebook', url: contact?.socialLinks?.facebook },
  ].filter((s) => Boolean(s.url));

  const affiliatedWebsites = branding?.affiliatedWebsites || [
    { name: 'Al Islam', url: 'https://www.alislam.org', description: '' },
    { name: 'Khalifatul Masih', url: 'https://www.khalifatulmasih.org', description: '' },
    { name: 'Humanity First', url: 'https://www.humanityfirst.org', description: '' },
    { name: 'MTA International', url: 'https://www.mta.tv', description: '' },
  ];

  return (
    <footer className="bg-[#063C30] text-[#F7F4EA] border-t border-[#C5A24F]/30 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Language Selector */}
          <div className="space-y-4">
            <BrandMark
              logoUrl={branding?.officialLogoUrl}
              label={branding?.platformName || 'Jalsa Salana Uganda'}
              inverted
            />
            <p className="text-sm text-[#F7F4EA]/75 leading-relaxed">
              {branding?.footerDescription ||
                'The official digital home of the 37th Jalsa Salana Uganda (8th–10th January 2027) at Rabwah Farm, Kyantamba, Kiboga District.'}
            </p>
            {languages.length > 0 && (
              <div className="pt-2">
                <label htmlFor="footer-language" className="block text-xs text-[#C5A24F] mb-1.5">
                  Site Language
                </label>
                <div className="inline-flex items-center gap-2 bg-[#0B5944] border border-[#C5A24F]/40 rounded-lg px-3 py-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#C5A24F]" aria-hidden="true" />
                  <select
                    id="footer-language"
                    value={lang}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-transparent text-[#F7F4EA] text-xs font-medium focus:outline-none cursor-pointer"
                  >
                    {languages.map((l) => (
                      <option key={l.code} value={l.code} className="text-[#063C30]">
                        {l.nativeName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Gathering Links */}
          <div>
            <h3 className="font-display text-base font-semibold text-[#C5A24F] mb-4">
              The Gathering
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F7F4EA]/80">
              {[
                { path: '/about', label: 'About Jalsa Salana' },
                { path: '/programme', label: 'Programme Timetable' },
                { path: '/speakers', label: 'Speakers & Guests' },
                { path: '/live', label: 'Live Streaming' },
                { path: '/gallery', label: 'Media Gallery' },
                { path: '/news', label: 'News & Announcements' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="hover:text-[#C5A24F] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Attendee & Service Links */}
          <div>
            <h3 className="font-display text-base font-semibold text-[#C5A24F] mb-4">
              Attendance & Service
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F7F4EA]/80">
              {[
                { path: '/registration', label: 'Participant Registration' },
                { path: '/venue', label: 'Venue & Directions' },
                { path: '/volunteer', label: 'Volunteer Registration' },
                { path: '/contact', label: 'Contact & Enquiries' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="hover:text-[#C5A24F] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Contact Information */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-[#C5A24F] mb-4">
              Official Desk
            </h3>
            <div className="space-y-2 text-sm text-[#F7F4EA]/80">
              <p>
                <span className="text-[#F7F4EA]/55 block text-xs">Organiser</span>
                {branding?.organizationName || 'Ahmadiyya Muslim Community Uganda'}
              </p>
              <p>
                <span className="text-[#F7F4EA]/55 block text-xs">Location</span>
                {contact?.location || 'Rabwah Farm, Kyantamba, Kiboga District, Uganda'}
              </p>
              <p>
                <span className="text-[#F7F4EA]/55 block text-xs">Email</span>
                <a
                  href={`mailto:${contact?.email || 'info@jalsasalana.org'}`}
                  className="hover:text-[#C5A24F] transition-colors"
                >
                  {contact?.email || 'info@jalsasalana.org'}
                </a>
              </p>
              <p>
                <span className="text-[#F7F4EA]/55 block text-xs">Telephone</span>
                <a
                  href="tel:+256776131529"
                  className="hover:text-[#C5A24F] transition-colors"
                >
                  {contact?.phone || '+256 776 131529'}
                </a>
              </p>
              {contact?.broadcastPartner && (
                <p>
                  <span className="text-[#F7F4EA]/55 block text-xs">Broadcast</span>
                  {contact.broadcastPartner}
                </p>
              )}
            </div>
            {socialEntries.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                {socialEntries.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C5A24F] hover:underline"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Affiliated Websites */}
        <div className="mt-10 pt-6 border-t border-[#F7F4EA]/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-[#F7F4EA]/55 uppercase tracking-wider font-medium">
            Affiliated Websites
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {affiliatedWebsites.map((site) => (
              <a
                key={site.url}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#F7F4EA]/80 hover:text-[#C5A24F] transition-colors"
              >
                {site.name}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#F7F4EA]/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F7F4EA]/65">
          <p>
            © {new Date().getFullYear()} {branding?.copyrightText || 'Ahmadiyya Muslim Community Uganda. All rights reserved.'}
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#C5A24F] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#C5A24F] transition-colors cursor-pointer"
            >
              Terms & Conditions
            </button>
          </div>
        </div>
      </div>

      {/* Legal Policy Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white text-[#172A26] rounded-2xl max-w-lg w-full p-6 md:p-8 shadow-xl">
            <h3 className="font-display text-2xl font-semibold text-[#063C30] mb-3">
              {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </h3>
            <p className="text-sm text-[#172A26]/80 leading-relaxed whitespace-pre-line">
              {legalModal === 'privacy'
                ? branding?.privacyPolicyText ||
                  'Participant and volunteer records submitted through this platform are used solely for Jalsa Salana Uganda event coordination, safety, hospitality, and official communication.'
                : branding?.termsText ||
                  'Attendance and registration are subject to official guidelines issued by the Jalsa Salana Uganda Organising Committee.'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 py-2 bg-[#063C30] text-[#F7F4EA] text-sm font-medium rounded-lg hover:bg-[#0B5944] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
