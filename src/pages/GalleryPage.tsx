import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { MediaAssetItem } from '../types/platform';
import { SafeImage } from '../components/SafeImage';

export function GalleryPage() {
  const { editionSlug } = usePlatform();
  const [media, setMedia] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/gallery?edition=${encodeURIComponent(editionSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setMedia(json.media || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editionSlug]);

  const categories = Array.from(new Set(media.map((m) => m.category)));
  const years = Array.from(new Set(media.map((m) => m.eventYear))).sort((a, b) => b - a);

  const filtered = media.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    if (yearFilter !== 'all' && String(m.eventYear) !== yearFilter) return false;
    return true;
  });

  const activeItem = activeIndex !== null ? filtered[activeIndex] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
            Media Archive
          </p>
          <h1 className="font-display text-4xl font-bold text-[#063C30]">Photo & Video Gallery</h1>
          <p className="text-sm text-[#172A26]/75">
            Curated photography and visual recordings from Jalsa Salana Uganda gatherings.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-[#063C30]/15 rounded-lg text-[#063C30]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter by year"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-[#063C30]/15 rounded-lg text-[#063C30]"
          >
            <option value="all">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-[4/3] bg-white rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-12 text-center">
          <p className="font-display text-xl text-[#063C30]">No media matched your selection.</p>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              onClick={() => setActiveIndex(idx)}
              className="break-inside-avoid block w-full text-left bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden hover:border-[#C5A24F] transition-colors cursor-pointer"
            >
              <div className="relative bg-[#063C30]">
                <SafeImage
                  src={item.mediaType === 'video' ? item.thumbnailUrl || item.url : item.url}
                  alt={item.title}
                  className="w-full h-auto object-cover"
                />
                {item.mediaType === 'video' && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <span className="w-12 h-12 rounded-full bg-[#C5A24F] text-[#063C30] flex items-center justify-center">
                      <Play className="w-5 h-5 fill-current" />
                    </span>
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="text-xs text-[#0B5944] flex items-center gap-2">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{item.eventYear}</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#063C30] mt-1">
                  {item.title}
                </h2>
                {item.caption && (
                  <p className="text-xs text-[#172A26]/70 mt-1 leading-relaxed">{item.caption}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-5xl w-full bg-[#172A26] text-[#F7F4EA] rounded-2xl overflow-hidden border border-[#C5A24F]/30">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <span className="text-sm font-medium">
                {activeItem.title} · <span className="text-[#C5A24F]">{activeItem.category}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setActiveIndex((activeIndex - 1 + filtered.length) % filtered.length)
                  }
                  aria-label="Previous item"
                  className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                  aria-label="Next item"
                  className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close lightbox"
                  className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[74vh]">
              {activeItem.mediaType === 'video' ? (
                <video src={activeItem.url} controls autoPlay className="max-h-[74vh] w-full" />
              ) : (
                <SafeImage
                  src={activeItem.url}
                  alt={activeItem.title}
                  className="max-h-[74vh] w-auto object-contain"
                />
              )}
            </div>
            {activeItem.caption && (
              <p className="px-5 py-3 text-sm text-[#F7F4EA]/80">{activeItem.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
