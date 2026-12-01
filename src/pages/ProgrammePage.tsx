import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Download, MapPin, Search, User } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ProgrammeSession, SpeakerProfile } from '../types/platform';

export function ProgrammePage() {
  const { data, editionSlug, navigate } = usePlatform();
  const [sessions, setSessions] = useState<ProgrammeSession[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/public/programme?edition=${encodeURIComponent(editionSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setSessions(json.sessions || []);
        setSpeakers(json.speakers || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editionSlug]);

  const days = Array.from(new Set(sessions.map((s) => s.dayNumber))).sort((a, b) => a - b);
  const categories = Array.from(new Set(sessions.map((s) => s.category)));
  const dayDescriptions = new Map<number, string>();
  for (const s of sessions) {
    if (!dayDescriptions.has(s.dayNumber)) {
      dayDescriptions.set(
        s.dayNumber,
        s.sessionDate ? `${s.dayLabel} (${s.sessionDate})` : s.dayLabel
      );
    }
  }

  const filtered = sessions.filter((s) => {
    if (selectedDay !== 'all' && s.dayNumber !== selectedDay) return false;
    if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        (s.speakerName || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        s.venueHall.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pdfUrl =
    data?.settings?.site_branding?.programmePdfUrl ||
    '/assets/aistudio/FINAL_JALSA_SALANA_2027_PROGRAMME_b3e6cd6e.pdf';
  const theme = data?.settings?.site_branding?.theme;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
            Official Convention Schedule
          </p>
          <h1 className="font-display text-4xl font-bold text-[#063C30]">
            {data?.edition.title || 'Jalsa Salana Uganda 2027'} Programme
          </h1>
          <p className="text-sm text-[#172A26]/75">
            {data?.edition.datesAnnounced && data.edition.startDate
              ? `8th – 10th January 2027 · ${data.edition.venueSummary}${
                  theme ? ` · Theme: ${theme}` : ''
                }`
              : 'Official dates and session timings will be published here upon confirmation.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 no-print">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download="37th-Jalsa-Salana-Uganda-2027-Programme.pdf"
            className="px-4 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944]"
          >
            <Download className="w-4 h-4" />
            <span>Download Programme PDF</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#063C30]/12 rounded-2xl p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDay('all');
              setSelectedCategory('all');
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              selectedDay === 'all' && selectedCategory === 'all'
                ? 'bg-[#063C30] text-[#F7F4EA]'
                : 'bg-[#F7F4EA] text-[#063C30] hover:bg-[#E7EEE8]'
            }`}
          >
            All Sessions ({sessions.length})
          </button>
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setSelectedDay(d);
                setSelectedCategory('all');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                selectedDay === d && selectedCategory === 'all'
                  ? 'bg-[#063C30] text-[#F7F4EA]'
                  : 'bg-[#F7F4EA] text-[#063C30] hover:bg-[#E7EEE8]'
              }`}
            >
              {dayDescriptions.get(d) || `Day ${d}`}
            </button>
          ))}
          {categories.includes('Ladies Jalsa Gah') && (
            <button
              type="button"
              onClick={() => {
                setSelectedDay('all');
                setSelectedCategory('Ladies Jalsa Gah');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                selectedCategory === 'Ladies Jalsa Gah'
                  ? 'bg-[#C5A24F] text-[#063C30]'
                  : 'bg-[#E7EEE8] text-[#063C30] hover:bg-[#d8e3da]'
              }`}
            >
              Ladies Jalsa Gah
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#0B5944] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions, speakers, or halls..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
            />
          </div>

          <select
            value={selectedDay === 'all' ? 'all' : String(selectedDay)}
            onChange={(e) =>
              setSelectedDay(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter by day"
            className="px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
          >
            <option value="all">All Convention Days</option>
            {days.map((d) => (
              <option key={d} value={d}>
                {dayDescriptions.get(d) || `Day ${d}`}
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
          >
            <option value="all">All Session Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sessions List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white/70 rounded-2xl animate-pulse border border-[#063C30]/10" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-10 text-center space-y-3">
          <Calendar className="w-8 h-8 text-[#C5A24F] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-[#063C30]">
            Programme Timetable To Be Announced
          </h2>
          <p className="text-sm text-[#172A26]/75 max-w-lg mx-auto leading-relaxed">
            {sessions.length === 0
              ? 'The detailed day-by-day session timetable is currently being finalized by the Programme Committee. Published sessions will appear here automatically.'
              : 'No sessions matched your active search or filter criteria.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigate('/registration')}
              className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg hover:bg-[#0B5944] cursor-pointer"
            >
              Register for Updates
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((session) => (
            <div
              key={session.id}
              className="bg-white border border-[#063C30]/12 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B5944]">
                  <span className="font-semibold">{session.dayLabel}</span>
                  {session.sessionDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{session.sessionDate}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{session.category}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#063C30]">
                  {session.title}
                </h3>
                {session.description && (
                  <p className="text-sm text-[#172A26]/80 leading-relaxed max-w-2xl">
                    {session.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#172A26]/75">
                  {session.speakerName && (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#C5A24F]" />
                      <span>{session.speakerName}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C5A24F]" />
                    <span>{session.venueHall}</span>
                  </span>
                </div>
              </div>

              <div className="bg-[#F7F4EA] border border-[#063C30]/12 rounded-xl px-4 py-3 text-center shrink-0 min-w-[150px]">
                <div className="flex items-center justify-center gap-1.5 text-xs text-[#0B5944] mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Session Time</span>
                </div>
                <div className="font-mono tabular-nums text-sm font-semibold text-[#063C30]">
                  {session.startTime} – {session.endTime}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {speakers.length > 0 && (
        <section className="pt-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-[#063C30]">
              Featured Speakers
            </h2>
            <button
              onClick={() => navigate('/speakers')}
              className="text-xs font-semibold text-[#0B5944] hover:underline cursor-pointer"
            >
              View All Profiles
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {speakers.slice(0, 3).map((sp) => (
              <div
                key={sp.id}
                className="bg-white border border-[#063C30]/12 rounded-xl p-5 space-y-1"
              >
                <h3 className="font-display text-lg font-semibold text-[#063C30]">{sp.fullName}</h3>
                <p className="text-xs font-medium text-[#0B5944]">{sp.officialTitle}</p>
                {sp.sessionTopic && (
                  <p className="text-xs text-[#172A26]/70 pt-1">{sp.sessionTopic}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
