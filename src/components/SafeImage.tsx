import React, { useState } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#063C30] via-[#0B5944] to-[#172A26] text-[#F7F4EA] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="mb-2 opacity-80">
          <rect x="7" y="7" width="26" height="26" stroke="#C5A24F" strokeWidth="1.2" />
          <rect x="7" y="7" width="26" height="26" transform="rotate(45 20 20)" stroke="#C5A24F" strokeWidth="1.2" />
        </svg>
        <span className="font-display text-sm tracking-wide text-[#F7F4EA]/90">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
