import React, { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { EventEdition } from '../types/platform';

interface CountdownTimerProps {
  edition: EventEdition;
  onRegisterClick: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  status: 'upcoming' | 'ongoing' | 'concluded';
}

function calculateRemaining(startIso: string, endIso: string | null): TimeRemaining {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : start + 3 * 24 * 60 * 60 * 1000;

  if (now >= end) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, status: 'concluded' };
  }
  if (now >= start) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, status: 'ongoing' };
  }

  const diff = start - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, status: 'upcoming' };
}

export function CountdownTimer({ edition, onRegisterClick }: CountdownTimerProps) {
  const hasOfficialDate = Boolean(edition.datesAnnounced && edition.startDate);
  const [remaining, setRemaining] = useState<TimeRemaining | null>(() =>
    hasOfficialDate && edition.startDate
      ? calculateRemaining(edition.startDate, edition.endDate)
      : null
  );

  useEffect(() => {
    if (!hasOfficialDate || !edition.startDate) {
      setRemaining(null);
      return;
    }
    const update = () => {
      if (edition.startDate) {
        setRemaining(calculateRemaining(edition.startDate, edition.endDate));
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [hasOfficialDate, edition.startDate, edition.endDate]);

  if (!hasOfficialDate || !remaining) {
    return (
      <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 md:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-[#0B5944]">
              <Calendar className="w-4 h-4 text-[#C5A24F]" aria-hidden="true" />
              <span>{edition.title}</span>
              <span aria-hidden="true">·</span>
              <span>Timezone: {edition.timezone}</span>
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#063C30]">
              Event Dates To Be Announced
            </h2>
            <p className="text-sm md:text-base text-[#172A26]/75 leading-relaxed">
              The National Organising Committee will publish the official dates and live countdown
              here once confirmed. Pre-registration and volunteer interest are open.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0">
            {['Days', 'Hours', 'Minutes', 'Seconds'].map((unit) => (
              <div
                key={unit}
                className="bg-[#F7F4EA] border border-[#C5A24F]/30 rounded-xl px-3 py-3 text-center min-w-[68px]"
              >
                <div className="font-mono tabular-nums text-xl md:text-2xl font-semibold text-[#063C30]">
                  TBA
                </div>
                <div className="text-[11px] font-medium text-[#172A26]/65 mt-1">{unit}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (remaining.status === 'ongoing') {
    return (
      <div className="bg-[#063C30] text-[#F7F4EA] rounded-2xl p-6 md:p-8 border border-[#C5A24F]/40">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs tracking-wider uppercase text-[#C5A24F] font-medium">
              Now In Session · {edition.timezone}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-semibold mt-1">
              {edition.title} Has Commenced
            </h2>
            <p className="text-sm text-[#F7F4EA]/80 mt-1">
              Follow live broadcasts and daily programme timings directly from this portal.
            </p>
          </div>
          <button
            onClick={onRegisterClick}
            className="px-6 py-3 bg-[#C5A24F] text-[#063C30] font-semibold text-sm rounded-lg hover:bg-[#d4b362] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Pass & Registration
          </button>
        </div>
      </div>
    );
  }

  if (remaining.status === 'concluded') {
    return (
      <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs tracking-wider uppercase text-[#0B5944] font-medium">
              Archive Edition · {edition.year}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#063C30] mt-1">
              {edition.title} Has Concluded
            </h2>
            <p className="text-sm text-[#172A26]/75 mt-1">
              Explore recorded sessions, highlights, and galleries from this gathering.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: remaining.days },
    { label: 'Hours', value: remaining.hours },
    { label: 'Minutes', value: remaining.minutes },
    { label: 'Seconds', value: remaining.seconds },
  ];

  return (
    <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 md:p-8 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0B5944]">
            <Clock className="w-4 h-4 text-[#C5A24F]" aria-hidden="true" />
            <span>Countdown to {edition.title}</span>
            <span aria-hidden="true">·</span>
            <span>{edition.timezone}</span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#063C30]">
            {new Date(edition.startDate!).toLocaleDateString('en-UG', {
              dateStyle: 'long',
              timeZone: edition.timezone,
            })}
          </h2>
          <p className="text-sm text-[#172A26]/75">{edition.venueSummary}</p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0">
          {units.map((u) => (
            <div
              key={u.label}
              className="bg-[#063C30] text-[#F7F4EA] rounded-xl px-3 sm:px-5 py-3 text-center border border-[#C5A24F]/30 min-w-[70px]"
            >
              <div className="font-mono tabular-nums text-2xl md:text-3xl font-semibold text-[#C5A24F]">
                {String(u.value).padStart(2, '0')}
              </div>
              <div className="text-[11px] font-medium text-[#F7F4EA]/80 mt-0.5">{u.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
