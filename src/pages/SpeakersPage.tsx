import React from 'react';
import { Users } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { SafeImage } from '../components/SafeImage';

export function SpeakersPage() {
  const { data, navigate } = usePlatform();
  const speakers = data?.speakers || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          Addresses & Dignitaries
        </p>
        <h1 className="font-display text-4xl font-bold text-[#063C30]">
          Speakers & Distinguished Guests
        </h1>
        <p className="text-base text-[#172A26]/75">
          Approved scholars, missionaries, community leaders, and distinguished guests addressing{' '}
          {data?.edition.title || 'Jalsa Salana Uganda 2027'}.
        </p>
      </header>

      {speakers.length === 0 ? (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-12 text-center space-y-3">
          <Users className="w-8 h-8 text-[#C5A24F] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-[#063C30]">
            Speaker Lineup To Be Announced
          </h2>
          <p className="text-sm text-[#172A26]/75 max-w-lg mx-auto leading-relaxed">
            In accordance with official event integrity guidelines, speaker names, biographies, and
            session assignments are published only after formal approval by the Organising
            Committee.
          </p>
          <button
            onClick={() => navigate('/programme')}
            className="mt-2 px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg hover:bg-[#0B5944] cursor-pointer"
          >
            View Programme Portal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {speakers.map((sp) => (
            <article
              key={sp.id}
              className="bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#063C30]">
                <SafeImage
                  src={sp.photoUrl}
                  alt={sp.fullName}
                  fallbackTitle={sp.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2 flex-1">
                <p className="text-xs font-semibold text-[#0B5944]">{sp.officialTitle}</p>
                <h2 className="font-display text-xl font-semibold text-[#063C30]">{sp.fullName}</h2>
                {sp.organization && (
                  <p className="text-xs text-[#172A26]/65">{sp.organization}</p>
                )}
                {sp.sessionTopic && (
                  <p className="text-xs font-medium text-[#063C30] pt-1">
                    Session: {sp.sessionTopic}
                  </p>
                )}
                {sp.biography && (
                  <p className="text-sm text-[#172A26]/80 pt-2 leading-relaxed">{sp.biography}</p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
