import React, { useState } from 'react';
import { ChevronDown, ArrowRight, ExternalLink, BookOpen } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  const { data, navigate } = usePlatform();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [purposeLang, setPurposeLang] = useState<'en' | 'lg' | 'both'>('both');
  const about = data?.settings?.cms_about;
  const branding = data?.settings?.site_branding;

  const affiliatedWebsites = branding?.affiliatedWebsites || [];
  const prescribedPrayers = about?.prescribedPrayers || [];
  const lugandaObjectives = about?.lugandaObjectives || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-16">
      {/* Header */}
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          About the Annual Convention
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#063C30]">
          Jalsa Salana: Faith, Brotherhood & Enlightenment
        </h1>
        <p className="text-base sm:text-lg text-[#172A26]/80 leading-relaxed">
          {about?.overview ||
            'Jalsa Salana is the annual spiritual convention of the Ahmadiyya Muslim Community, uniting believers and guests in prayer, sacred knowledge, and community service.'}
        </p>
      </header>

      {/* Heritage Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#063C30]/12 min-h-[320px]">
          <SafeImage
            src="/assets/aistudio/whats_is_this_spiritual_gathering_be3b0600.jpeg"
            alt="Civic leaders, clergy, and community members gathered at Jalsa Salana Uganda"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="lg:col-span-6 bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#063C30] mb-2">
              Historical Foundation
            </h2>
            <p className="text-sm sm:text-base text-[#172A26]/80 leading-relaxed">
              {about?.history}
            </p>
          </div>
          <div className="pt-4 border-t border-[#063C30]/10">
            <h2 className="font-display text-2xl font-semibold text-[#063C30] mb-2">
              Spiritual Purpose & Religious Significance
            </h2>
            <p className="text-sm sm:text-base text-[#172A26]/80 leading-relaxed">
              {about?.purpose}
            </p>
          </div>
        </div>
      </div>

      {/* Why Are You Attending the Annual Convention? (English & Luganda) */}
      <section className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#063C30]/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944] mb-1">
              From the Writings of the Promised Messiah (as) · {about?.quoteSource || 'Majmuo-e-Ishtiharat, vol. 1, pg 341'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#063C30]">
              Why Are You Attending the Annual Convention?
            </h2>
            <p className="text-sm text-[#172A26]/70 mt-1">
              Lwaki weetabye mu lukungaana lw&apos;omwaka?
            </p>
          </div>

          {lugandaObjectives.length > 0 && (
            <div className="inline-flex bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg p-1 shrink-0">
              {[
                { key: 'both', label: 'English & Luganda' },
                { key: 'en', label: 'English' },
                { key: 'lg', label: 'Luganda' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPurposeLang(opt.key as 'en' | 'lg' | 'both')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    purposeLang === opt.key
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#063C30] hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {(about?.objectives || []).map((obj, idx) => {
            const lug = lugandaObjectives[idx];
            return (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-xl bg-[#F7F4EA]/70 border border-[#063C30]/10 space-y-2"
              >
                <div className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-[#C5A24F] mt-1 shrink-0">
                    0{idx + 1}.
                  </span>
                  <div className="space-y-2 flex-1">
                    {(purposeLang === 'en' || purposeLang === 'both') && (
                      <p className="text-sm sm:text-base text-[#172A26]/90 leading-relaxed">{obj}</p>
                    )}
                    {(purposeLang === 'lg' || purposeLang === 'both') && lug && (
                      <p className="text-sm text-[#0B5944] leading-relaxed italic">
                        <span className="not-italic font-semibold uppercase text-[11px] tracking-wider mr-1.5">
                          Luganda:
                        </span>
                        {lug}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Prayers Prescribed by Huzoor-e-Anwar */}
      {prescribedPrayers.length > 0 && (
        <section className="bg-[#063C30] text-[#F7F4EA] border border-[#C5A24F]/30 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C5A24F]">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>{about?.prescribedPrayersSource || 'Prayers Prescribed by Huzoor-e-Anwar (Friday Sermon, 23 August 2024)'}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F4EA]">
              Prescribed Daily Supplications
            </h2>
          </div>

          <div className="space-y-5">
            {prescribedPrayers.map((prayer, idx) => (
              <article
                key={idx}
                className="bg-white/6 border border-[#C5A24F]/25 rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-semibold text-[#C5A24F]">
                    Prayer 0{idx + 1}
                  </span>
                </div>
                <p
                  className="font-arabic text-2xl sm:text-3xl text-[#C5A24F] leading-loose text-right"
                  dir="rtl"
                  lang="ar"
                >
                  {prayer.arabic}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/10 text-sm">
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-[#C5A24F] font-semibold">
                      English Translation & Guidance
                    </p>
                    <p className="text-[#F7F4EA]/90 leading-relaxed">&ldquo;{prayer.english}&rdquo;</p>
                    <p className="text-xs text-[#F7F4EA]/70 leading-relaxed">{prayer.guidanceEnglish}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-[#C5A24F] font-semibold">
                      Luganda Translation & Guidance
                    </p>
                    <p className="text-[#F7F4EA]/90 leading-relaxed">&ldquo;{prayer.luganda}&rdquo;</p>
                    <p className="text-xs text-[#F7F4EA]/70 leading-relaxed">{prayer.guidanceLuganda}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Etiquettes & Affiliated Websites */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944] mb-2">
            Guest Guidance
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#063C30] mb-5">
            Etiquettes of Attending
          </h2>
          <ol className="space-y-4">
            {(about?.etiquettes || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-[#172A26]/85 leading-relaxed">
                <span className="font-mono text-xs font-semibold text-[#C5A24F] mt-0.5 shrink-0">
                  0{idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-[#E7EEE8] border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944] mb-2">
              Official Resources
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#063C30]">
              Affiliated Ahmadiyya Websites
            </h2>
          </div>

          <div className="space-y-3">
            {(affiliatedWebsites.length > 0
              ? affiliatedWebsites
              : [
                  { name: 'Al Islam', url: 'https://www.alislam.org', description: 'The Official Website of the Ahmadiyya Muslim Community.' },
                  { name: 'Khalifatul Masih', url: 'https://www.khalifatulmasih.org', description: 'Official website of His Holiness Mirza Masroor Ahmad (aba).' },
                  { name: 'Humanity First', url: 'https://www.humanityfirst.org', description: 'International relief and aid agency serving 52 countries.' },
                  { name: 'MTA International', url: 'https://www.mta.tv', description: '24-hour global Islamic broadcast channel.' },
                ]
            ).map((site) => (
              <a
                key={site.url}
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block bg-white border border-[#063C30]/12 hover:border-[#C5A24F] rounded-xl p-4 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold text-[#063C30]">
                    {site.name}
                  </span>
                  <ExternalLink className="w-4 h-4 text-[#0B5944]" aria-hidden="true" />
                </div>
                <p className="text-xs text-[#172A26]/75 mt-1">{site.description}</p>
              </a>
            ))}
          </div>
        </section>
      </div>

      {/* Frequently Asked Questions */}
      <section className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#063C30] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-[#063C30]/10">
          {(about?.faqs || []).map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="py-4">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left font-medium text-[#063C30] cursor-pointer"
                >
                  <span className="font-display text-lg">{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#0B5944] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-[#172A26]/80 leading-relaxed max-w-3xl">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="bg-[#E7EEE8] border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#063C30]">
            Ready to Attend or Serve?
          </h3>
          <p className="text-sm text-[#172A26]/75 mt-1">
            Register as a participant or submit your volunteer department preference.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            onClick={() => navigate('/registration')}
            className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-sm font-medium rounded-lg hover:bg-[#0B5944] inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Register Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/volunteer')}
            className="px-5 py-2.5 bg-white text-[#063C30] border border-[#063C30]/20 text-sm font-medium rounded-lg hover:bg-[#F7F4EA] cursor-pointer"
          >
            Volunteer Portal
          </button>
        </div>
      </div>
    </div>
  );
}
