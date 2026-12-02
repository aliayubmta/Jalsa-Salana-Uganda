import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Radio,
  Users,
  HandHeart,
  Megaphone,
  UserCheck,
  Clock,
  Download,
  ExternalLink,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { usePlatform } from '../context/PlatformContext';
import { CountdownTimer } from '../components/CountdownTimer';
import { SafeImage } from '../components/SafeImage';
import { MediaAssetItem, NewsArticleItem } from '../types/platform';

export function HomePage() {
  const { data, navigate, t } = usePlatform();
  const [lightboxItem, setLightboxItem] = useState<MediaAssetItem | null>(null);
  const [flyerModalOpen, setFlyerModalOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(null);

  if (!data) return null;
  const { edition, settings, livestreams, featuredNews, highlightSessions, galleryPreview, speakers } = data;
  const branding = settings.site_branding;
  const contact = settings.contact_info;
  const about = settings.cms_about;
  const primaryStream = livestreams[0] || null;
  const officialFlyerUrl =
    branding?.officialFlyerUrl || '/assets/aistudio/WhatsApp_Image_2026-11-23_at_00.21.02_45523b6d.jpeg';
  const officialPdfUrl =
    branding?.programmePdfUrl || '/assets/aistudio/FINAL_JALSA_SALANA_2027_PROGRAMME_b3e6cd6e.pdf';
  const exhibitions =
    branding?.exhibitions && branding.exhibitions.length > 0
      ? branding.exhibitions
      : [
          'Makhzane Tasweer',
          'Waqf-e-Nau',
          'MTA (Muslim Television Ahmadiyya)',
          'Humanity First',
          'Book Exhibition',
          'Tabligh Tent',
        ];

  const highlightCards = [
    {
      title: 'Online Registration',
      desc: 'Register as an individual, family, or international delegate and receive your QR pass.',
      icon: UserCheck,
      path: '/registration',
    },
    {
      title: 'Event Programme',
      desc: 'Explore session timings, addresses, prayer schedules, and speaker appearances.',
      icon: Calendar,
      path: '/programme',
    },
    {
      title: 'Volunteer Service',
      desc: 'Apply to serve in hospitality, security, transport, or technical convention teams.',
      icon: HandHeart,
      path: '/volunteer',
    },
    {
      title: 'Live Streaming',
      desc: 'Watch live exclusively on HILL TV (Sami Wa Basri Uganda Dept) and access recorded addresses.',
      icon: Radio,
      path: '/live',
    },
    {
      title: 'Venue & Directions',
      desc: 'Directions to Rabwah Farm, Kyantamba, Kiboga District, parking, and facilities.',
      icon: MapPin,
      path: '/venue',
    },
    {
      title: 'Latest Announcements',
      desc: 'Read official notices and updates from the National Organising Committee.',
      icon: Megaphone,
      path: '/news',
    },
  ];

  const formatEventDateRange = () => {
    if (!edition.datesAnnounced || !edition.startDate) {
      return 'Event dates to be announced';
    }
    const start = new Date(edition.startDate);
    if (!edition.endDate) {
      return start.toLocaleDateString('en-UG', { dateStyle: 'long', timeZone: edition.timezone });
    }
    const end = new Date(edition.endDate);
    const startDay = new Intl.DateTimeFormat('en-UG', { day: 'numeric', timeZone: edition.timezone }).format(start);
    const endDay = new Intl.DateTimeFormat('en-UG', { day: 'numeric', timeZone: edition.timezone }).format(end);
    const startMonthYear = new Intl.DateTimeFormat('en-UG', {
      month: 'long',
      year: 'numeric',
      timeZone: edition.timezone,
    }).format(start);
    const endMonthYear = new Intl.DateTimeFormat('en-UG', {
      month: 'long',
      year: 'numeric',
      timeZone: edition.timezone,
    }).format(end);
    if (startMonthYear === endMonthYear) {
      return `${startDay}–${endDay} ${startMonthYear}`;
    }
    return `${start.toLocaleDateString('en-UG', {
      dateStyle: 'medium',
      timeZone: edition.timezone,
    })} – ${end.toLocaleDateString('en-UG', {
      dateStyle: 'medium',
      timeZone: edition.timezone,
    })}`;
  };

  const eventDateDisplay = formatEventDateRange();

  return (
    <div>
      {/* C. Cinematic Hero Section */}
      <section className="relative min-h-[600px] lg:min-h-[680px] flex items-center bg-[#063C30] overflow-hidden">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-02_at_01.25.28__3__2d762b63.jpeg"
          alt="Congregation gathered inside the main Jalsa Salana Uganda pavilion tent"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#063C30]/95 via-[#063C30]/82 to-[#063C30]/55"
          aria-hidden="true"
        />
        <div className="absolute inset-0 islamic-lattice-bg opacity-45" aria-hidden="true" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-24 w-full">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl space-y-6"
          >
            <p className="font-arabic text-xl sm:text-2xl text-[#C5A24F] tracking-wide" dir="rtl" lang="ar">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium tracking-wider uppercase text-[#F7F4EA]/85">
              <span>Ahmadiyya Muslim Community Uganda</span>
              <span aria-hidden="true" className="text-[#C5A24F]">·</span>
              <span>Annual Spiritual Convention</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#F7F4EA] leading-[1.08] tracking-tight">
              {t('hero.heading', edition.title.toUpperCase())}
            </h1>

            <p className="font-display text-xl sm:text-2xl text-[#C5A24F] font-medium">
              {t('hero.subheading', edition.subtitle)}
            </p>

            {branding?.theme && (
              <p className="text-sm sm:text-base font-medium text-[#F7F4EA] tracking-wide">
                Theme: <span className="text-[#C5A24F]">{branding.theme}</span>
              </p>
            )}

            <p className="text-base sm:text-lg text-[#F7F4EA]/88 leading-relaxed max-w-2xl">
              {edition.tagline}
            </p>

            {/* Unfabricated Official Status Bar */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-[#F7F4EA]/90">
              <span className="inline-flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#C5A24F]" aria-hidden="true" />
                <span>{eventDateDisplay}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C5A24F]" aria-hidden="true" />
                <span>{edition.venueSummary}</span>
              </span>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                onClick={() => navigate('/registration')}
                className="px-6 py-3.5 bg-[#C5A24F] hover:bg-[#d3b05d] text-[#063C30] font-semibold text-sm rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{t('cta.registerNow', 'REGISTER NOW')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => navigate('/programme')}
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-[#F7F4EA] border border-[#F7F4EA]/30 font-medium text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {t('cta.exploreProgramme', 'VIEW PROGRAMME')}
              </button>
              <button
                onClick={() => navigate('/live')}
                className="px-5 py-3.5 text-[#C5A24F] hover:text-[#F7F4EA] font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Radio className="w-4 h-4" aria-hidden="true" />
                <span>{t('cta.watchLive', 'WATCH LIVE')}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* D. Live Countdown Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-10 relative z-20">
        <CountdownTimer edition={edition} onRegisterClick={() => navigate('/registration')} />
      </section>

      {/* E. Event Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944] mb-2">
              Delegate Services
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#063C30]">
              Prepare for Jalsa Salana Uganda
            </h2>
          </div>
          <p className="text-sm text-[#172A26]/70 max-w-md">
            Essential portals for participant registration, hospitality, programme timetables, and
            real-time updates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {highlightCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                onClick={() => navigate(card.path)}
                className="group text-left bg-white border border-[#063C30]/12 hover:border-[#C5A24F] rounded-2xl p-6 transition-all hover:-translate-y-0.5 shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#E7EEE8] text-[#063C30] flex items-center justify-center group-hover:bg-[#063C30] group-hover:text-[#C5A24F] transition-colors">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs text-[#0B5944]/60">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#063C30] mb-2">
                  {card.title}
                </h3>
                <p className="text-sm text-[#172A26]/75 leading-relaxed mb-4">{card.desc}</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5944] group-hover:text-[#063C30]">
                  <span>Open Portal</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* F. Editorial About Jalsa Salana */}
      <section className="bg-white border-y border-[#063C30]/10 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] rounded-2xl overflow-hidden border border-[#063C30]/12">
                <SafeImage
                  src="/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.00_b7155b27.jpeg"
                  alt="Congregation gathered under the Jalsa Salana Uganda pavilion tent"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                Spiritual Purpose & Heritage
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#063C30]">
                What is Jalsa Salana?
              </h2>
              <p className="text-base text-[#172A26]/85 leading-relaxed">
                {about?.overview ||
                  'Jalsa Salana is the annual spiritual gathering of the Ahmadiyya Muslim Community, dedicated to strengthening faith, increasing religious knowledge, and uniting brothers and sisters in selfless brotherhood.'}
              </p>
              <p className="text-sm text-[#172A26]/75 leading-relaxed">
                {about?.history ||
                  'Instituted in 1891 in Qadian, India, by Hazrat Mirza Ghulam Ahmad (peace be upon him), Jalsa Salana continues worldwide as an emblem of peace, devotion, and hospitality.'}
              </p>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#063C30]/10">
                {(about?.objectives || []).slice(0, 4).map((obj, idx) => (
                  <div key={idx} className="text-sm text-[#172A26]/80">
                    <span className="font-mono text-xs text-[#C5A24F] font-semibold mr-2">
                      0{idx + 1}.
                    </span>
                    {obj}
                  </div>
                ))}
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <button
                  onClick={() => navigate('/about')}
                  className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-sm font-medium rounded-lg hover:bg-[#0B5944] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Read History, Prayers & Luganda Guide</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/volunteer')}
                  className="px-5 py-2.5 bg-[#E7EEE8] text-[#063C30] text-sm font-medium rounded-lg hover:bg-[#d8e4da] transition-colors cursor-pointer"
                >
                  Serve as a Volunteer
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. Official Event Information & Flyer / Exhibitions Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="bg-[#E7EEE8] border border-[#063C30]/12 rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                Official Specification
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#063C30] mt-1">
                {edition.title} — Key Event Information
              </h2>
            </div>
            <span className="text-xs font-medium text-[#063C30]">
              Edition Year: <strong className="font-mono">{edition.year}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">
                Event Dates
              </p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {eventDateDisplay}
              </p>
              <p className="text-xs text-[#172A26]/65 mt-1">{edition.durationText}</p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">Venue</p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {edition.venueSummary}
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">
                Official Theme
              </p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {branding?.theme || 'Justice is the Key to Global Peace'}
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">
                Registration Status
              </p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {edition.registrationOpen ? 'Open for Registration' : 'Registration Closed'}
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">
                Official Broadcast Channel
              </p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {contact?.broadcastPartner || 'HILL TV (Sami Wa Basri Uganda Dept)'}
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border border-[#063C30]/10">
              <p className="text-xs font-medium text-[#0B5944] uppercase tracking-wider">
                Organising Desk
              </p>
              <p className="font-display text-lg font-semibold text-[#063C30] mt-1">
                {contact?.phone || '+256 776 131529'}
              </p>
              <p className="text-xs text-[#172A26]/70 mt-0.5">
                {contact?.email || 'info@jalsasalana.org'}
              </p>
            </div>
          </div>
        </div>

        {/* Official Flyer & Exhibitions Not To Miss Out */}
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() => setFlyerModalOpen(true)}
                className="group block w-full text-left rounded-2xl overflow-hidden border border-[#063C30]/15 bg-[#F7F4EA] hover:border-[#C5A24F] transition-colors cursor-pointer"
                aria-label="Enlarge Jalsa Salana Uganda exhibition tent photo"
              >
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.24.54_09511ad0.jpeg"
                  alt="Jalsa Salana Uganda Exhibition Pavilion Tent"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-300"
                />
              </button>
              <p className="text-xs text-[#172A26]/65 mt-2.5 text-center">
                Official Exhibition Pavilion · Click to enlarge
              </p>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                  On-Site Pavilions & Media
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#063C30] mt-1">
                  Exhibitions Not To Miss Out
                </h2>
                <p className="text-sm text-[#172A26]/75 mt-2 leading-relaxed">
                  Alongside the main spiritual addresses at Rabwah Farm, Kyantamba, delegates can
                  visit six official departmental exhibitions throughout the convention grounds.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#063C30]/10">
                {exhibitions.map((exhibition, idx) => (
                  <div
                    key={exhibition}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F4EA] border border-[#063C30]/10"
                  >
                    <span className="font-mono text-xs font-semibold text-[#C5A24F] mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span className="font-display text-base font-semibold text-[#063C30]">
                      {exhibition}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={officialPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download 2027 Programme Booklet (PDF)</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/live')}
                  className="px-5 py-2.5 bg-[#E7EEE8] hover:bg-[#d8e4da] text-[#063C30] text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Radio className="w-4 h-4 text-[#0B5944]" aria-hidden="true" />
                  <span>Watch Live on HILL TV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Programme Highlights & I. Speakers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Programme Highlights */}
          <div className="lg:col-span-7 bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                  Schedule
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#063C30] mt-1">
                  Programme Highlights
                </h2>
              </div>
              <button
                onClick={() => navigate('/programme')}
                className="text-xs font-semibold text-[#0B5944] hover:text-[#063C30] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View Full Programme</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {highlightSessions.length > 0 ? (
              <div className="divide-y divide-[#063C30]/10">
                {highlightSessions.map((s) => (
                  <div key={s.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B5944]">
                      <span className="font-semibold">{s.dayLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {s.startTime} – {s.endTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{s.venueHall}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#063C30] mt-1">
                      {s.title}
                    </h3>
                    {s.speakerName && (
                      <p className="text-sm text-[#172A26]/75 mt-0.5">Speaker: {s.speakerName}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#F7F4EA] border border-[#063C30]/10 rounded-xl p-6 text-center space-y-2">
                <Clock className="w-6 h-6 text-[#C5A24F] mx-auto" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold text-[#063C30]">
                  Official 2027 Programme To Be Announced
                </h3>
                <p className="text-sm text-[#172A26]/75 max-w-md mx-auto">
                  Session timings, Quranic recitations, scholarly addresses, and congregational
                  prayer schedules will be published here once approved by the Programme Committee.
                </p>
                <button
                  onClick={() => navigate('/programme')}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-medium rounded-lg hover:bg-[#0B5944] cursor-pointer"
                >
                  <span>Open Programme Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Speakers & Distinguished Guests */}
          <div className="lg:col-span-5 bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                  Addresses
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#063C30] mt-1">
                  Speakers & Guests
                </h2>
              </div>
              <button
                onClick={() => navigate('/speakers')}
                className="text-xs font-semibold text-[#0B5944] hover:text-[#063C30] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All Speakers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {speakers.length > 0 ? (
              <div className="space-y-4">
                {speakers.slice(0, 4).map((sp) => (
                  <div
                    key={sp.id}
                    className="flex items-start gap-3.5 pb-4 border-b border-[#063C30]/10 last:border-none last:pb-0"
                  >
                    <SafeImage
                      src={sp.photoUrl}
                      alt={sp.fullName}
                      fallbackTitle={sp.fullName.slice(0, 2).toUpperCase()}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#C5A24F]/30"
                    />
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#063C30]">
                        {sp.fullName}
                      </h3>
                      <p className="text-xs text-[#0B5944] font-medium">{sp.officialTitle}</p>
                      {sp.sessionTopic && (
                        <p className="text-xs text-[#172A26]/70 mt-1">{sp.sessionTopic}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#F7F4EA] border border-[#063C30]/10 rounded-xl p-6 text-center space-y-2">
                <Users className="w-6 h-6 text-[#C5A24F] mx-auto" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold text-[#063C30]">
                  Speakers To Be Announced
                </h3>
                <p className="text-sm text-[#172A26]/75">
                  Confirmed national and international speakers and distinguished guests will appear
                  here upon official confirmation.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* J. Registration Call-to-Action Banner */}
      <section className="relative bg-[#063C30] text-[#F7F4EA] py-16 overflow-hidden">
        <div className="absolute inset-0 islamic-lattice-bg opacity-35" aria-hidden="true" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A24F]">
            Online Participant Registration
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F7F4EA]">
            BE PART OF {edition.title.toUpperCase()}
          </h2>
          <p className="text-base text-[#F7F4EA]/80 max-w-2xl mx-auto leading-relaxed">
            Confirm your attendance early so our hospitality, accommodation, and security teams can
            serve you and your family seamlessly. Receive your digital QR registration pass
            immediately.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/registration')}
              className="px-7 py-3.5 bg-[#C5A24F] hover:bg-[#d3b05d] text-[#063C30] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              REGISTER FOR JALSA
            </button>
            <button
              onClick={() => navigate('/volunteer')}
              className="px-6 py-3.5 bg-transparent hover:bg-white/10 text-[#F7F4EA] border border-[#F7F4EA]/35 font-medium text-sm rounded-lg transition-colors cursor-pointer"
            >
              Apply as Volunteer
            </button>
          </div>
        </div>
      </section>

      {/* K. Gallery Preview & L. Live Streaming Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 space-y-16">
        {/* Gallery Preview */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                Visual Archive
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#063C30] mt-1">
                Moments of Faith & Hospitality
              </h2>
            </div>
            <button
              onClick={() => navigate('/gallery')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5944] hover:text-[#063C30] cursor-pointer"
            >
              <span>View Full Gallery</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {galleryPreview.slice(0, 4).map((item) => (
              <button
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="group text-left bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden hover:border-[#C5A24F] transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#063C30]">
                  <SafeImage
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover object-top group-hover:scale-103 transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs text-[#0B5944] flex items-center gap-2">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{item.eventYear}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#063C30] mt-1">
                    {item.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Live Streaming Preview */}
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                <Radio className="w-4 h-4 text-[#C5A24F]" aria-hidden="true" />
                <span>
                  {data.youtubeChannel?.isLiveNow || primaryStream?.status === 'live'
                    ? 'Broadcasting Live Now · Hill TV'
                    : 'Hill TV Live & Recorded Programmes'}
                </span>
              </div>
              <h2 className="font-display text-3xl font-semibold text-[#063C30]">
                {primaryStream?.title || '37th Jalsa Salana Uganda — Live on Hill TV'}
              </h2>
              <p className="text-sm text-[#172A26]/75 leading-relaxed">
                {data.recentRecordedVideos && data.recentRecordedVideos.length > 0 && !data.youtubeChannel?.isLiveNow
                  ? `Watch live Jalsa Salana broadcasts and recorded programmes exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department. Latest recording: ${data.recentRecordedVideos[0].title}.`
                  : primaryStream?.description ||
                    'Join delegates worldwide exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.'}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => navigate('/live')}
                  className="px-5 py-2.5 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Open Live & Recorded Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={
                    data.youtubeChannel?.handleUrl ||
                    'https://www.youtube.com/@samiwabasriugandatrueislam688'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-[#E7EEE8] hover:bg-[#d8e4da] text-[#063C30] text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Hill TV YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            <div className="lg:col-span-7">
              {(() => {
                const liveOrRecordedId =
                  primaryStream?.youtubeVideoId ||
                  (data.youtubeChannel?.isLiveNow ? data.youtubeChannel.liveVideoId : null) ||
                  data.recentRecordedVideos?.[0]?.videoId ||
                  null;
                const embedSrc = liveOrRecordedId
                  ? `https://www.youtube.com/embed/${liveOrRecordedId}?rel=0`
                  : data.youtubeChannel?.playlistEmbedUrl ||
                    'https://www.youtube.com/embed/videoseries?list=UUj7Lj5MsFVUwqFBli6kAxVw';
                return (
                  <div className="aspect-video rounded-xl overflow-hidden border border-[#063C30]/15 bg-black">
                    <iframe
                      src={embedSrc}
                      title={
                        data.recentRecordedVideos?.[0]?.title ||
                        primaryStream?.title ||
                        'Hill TV Jalsa Salana Uganda Broadcast'
                      }
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* M. News & Announcements */}
      <section className="bg-white border-t border-[#063C30]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
                Press & Notices
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#063C30] mt-1">
                News & Official Announcements
              </h2>
            </div>
            <button
              onClick={() => navigate('/news')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5944] hover:text-[#063C30] cursor-pointer"
            >
              <span>All News & Notices</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredNews.map((article) => (
              <article
                key={article.id}
                className="bg-[#F7F4EA] border border-[#063C30]/12 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/9] bg-[#063C30]">
                  <SafeImage
                    src={article.coverImageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-xs text-[#0B5944] flex items-center gap-2">
                      <span className="font-semibold">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(article.publishedAt).toLocaleDateString('en-UG', {
                          dateStyle: 'medium',
                        })}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#063C30] mt-2">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#172A26]/75 mt-2 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedArticle(article)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#063C30] hover:text-[#0B5944] cursor-pointer"
                  >
                    <span>Read more</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-4xl w-full bg-[#172A26] text-[#F7F4EA] rounded-2xl overflow-hidden border border-[#C5A24F]/30">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div className="text-sm font-medium">
                {lightboxItem.title} · <span className="text-[#C5A24F]">{lightboxItem.category}</span>
              </div>
              <button
                onClick={() => setLightboxItem(null)}
                aria-label="Close lightbox"
                className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              <SafeImage
                src={lightboxItem.url}
                alt={lightboxItem.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            {lightboxItem.caption && (
              <p className="px-5 py-3 text-sm text-[#F7F4EA]/80">{lightboxItem.caption}</p>
            )}
          </div>
        </div>
      )}

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-xs font-semibold text-[#0B5944]">
                {selectedArticle.category} ·{' '}
                {new Date(selectedArticle.publishedAt).toLocaleDateString('en-UG', {
                  dateStyle: 'long',
                })}
              </span>
              <button
                onClick={() => setSelectedArticle(null)}
                aria-label="Close article"
                className="p-1.5 rounded-lg hover:bg-[#E7EEE8] text-[#063C30] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#063C30] mb-4">
              {selectedArticle.title}
            </h2>
            {selectedArticle.coverImageUrl && (
              <div className="aspect-[16/9] rounded-xl overflow-hidden mb-5">
                <SafeImage
                  src={selectedArticle.coverImageUrl}
                  alt={selectedArticle.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="text-sm sm:text-base text-[#172A26]/85 leading-relaxed whitespace-pre-line space-y-4">
              {selectedArticle.content}
            </div>
            <div className="mt-6 pt-4 border-t border-[#063C30]/10 text-xs text-[#172A26]/60">
              Published by {selectedArticle.authorName}
            </div>
          </div>
        </div>
      )}
      {/* Flyer Modal */}
      {flyerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-3xl w-full bg-[#172A26] text-[#F7F4EA] rounded-2xl overflow-hidden border border-[#C5A24F]/30">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div className="text-sm font-medium">
                Jalsa Salana Uganda Exhibition Pavilion
              </div>
              <button
                onClick={() => setFlyerModalOpen(false)}
                aria-label="Close exhibition photo preview"
                className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[78vh]">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.24.54_09511ad0.jpeg"
                alt="Jalsa Salana Uganda Exhibition Pavilion Tent"
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
