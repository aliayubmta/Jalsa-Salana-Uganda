import React from 'react';

const OFFICIAL_LOGO_FALLBACK = '/assets/aistudio/WhatsApp_Image_2026-11-30_at_23.17.54_13faca7a.jpeg';

interface BrandMarkProps {
  logoUrl?: string;
  label?: string;
  inverted?: boolean;
}

export function BrandMark({
  logoUrl,
  label = 'Jalsa Salana Uganda',
  inverted = false,
}: BrandMarkProps) {
  const src = logoUrl || OFFICIAL_LOGO_FALLBACK;

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <img
        src={src}
        alt={label}
        referrerPolicy="no-referrer"
        className="h-10 w-10 rounded-full object-cover bg-white p-0.5 border border-[#C5A24F]/60 shadow-xs shrink-0"
      />
      <span
        className={`font-display text-lg font-semibold tracking-tight whitespace-nowrap ${
          inverted ? 'text-[#F7F4EA]' : 'text-[#063C30]'
        }`}
      >
        {label}
      </span>
    </span>
  );
}
