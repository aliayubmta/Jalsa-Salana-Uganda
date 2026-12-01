import React, { useEffect, useState } from 'react';
import { Megaphone, Search, Share2, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { AnnouncementItem, NewsArticleItem } from '../types/platform';
import { SafeImage } from '../components/SafeImage';

export function NewsPage() {
  const { editionSlug } = usePlatform();
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<NewsArticleItem | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/news?edition=${encodeURIComponent(editionSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setArticles(json.articles || []);
        setAnnouncements(json.announcements || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editionSlug]);

  const categories = Array.from(new Set(articles.map((a) => a.category)));
  const filtered = articles.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleShare = (article: NewsArticleItem) => {
    const shareUrl = `${window.location.origin}/news?article=${encodeURIComponent(article.slug)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedSlug(article.slug);
    window.setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
            Official Communications
          </p>
          <h1 className="font-display text-4xl font-bold text-[#063C30]">
            News & Announcements
          </h1>
          <p className="text-sm text-[#172A26]/75">
            Verified notices, press updates, and community briefings from the National Organising
            Committee.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#0B5944] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="pl-9 pr-3.5 py-2 text-xs bg-white border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs bg-white border border-[#063C30]/15 rounded-lg"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Active Announcements Strip */}
      {announcements.length > 0 && (
        <section className="bg-[#063C30] text-[#F7F4EA] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#C5A24F]">
            <Megaphone className="w-4 h-4" />
            <span>Official Announcements</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-[#0B5944]/60 border border-[#C5A24F]/25 rounded-xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[#F7F4EA]">
                    {ann.title}
                  </h2>
                  <span className="text-[11px] text-[#F7F4EA]/65 shrink-0">
                    {new Date(ann.publishedAt).toLocaleDateString('en-UG', { dateStyle: 'medium' })}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#F7F4EA]/85 leading-relaxed">
                  {ann.message}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-72 bg-white rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-10 text-center">
          <p className="font-display text-xl text-[#063C30]">No articles matched your query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-[#063C30]">
                <SafeImage
                  src={article.coverImageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover"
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
                  <h2 className="font-display text-2xl font-semibold text-[#063C30] mt-2">
                    {article.title}
                  </h2>
                  <p className="text-sm text-[#172A26]/75 mt-2 leading-relaxed">
                    {article.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#063C30]/10">
                  <button
                    onClick={() => setSelected(article)}
                    className="text-sm font-semibold text-[#063C30] hover:text-[#0B5944] cursor-pointer"
                  >
                    Read Full Article
                  </button>
                  <button
                    onClick={() => handleShare(article)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#0B5944] hover:text-[#063C30] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{copiedSlug === article.slug ? 'Link Copied' : 'Share'}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="text-xs font-semibold text-[#0B5944]">
                {selected.category} ·{' '}
                {new Date(selected.publishedAt).toLocaleDateString('en-UG', { dateStyle: 'long' })}
              </span>
              <button
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg hover:bg-[#E7EEE8] cursor-pointer"
              >
                <X className="w-5 h-5 text-[#063C30]" />
              </button>
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#063C30] mb-4">
              {selected.title}
            </h2>
            {selected.coverImageUrl && (
              <div className="aspect-[16/9] rounded-xl overflow-hidden mb-5">
                <SafeImage
                  src={selected.coverImageUrl}
                  alt={selected.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="text-sm sm:text-base text-[#172A26]/85 leading-relaxed whitespace-pre-line">
              {selected.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
