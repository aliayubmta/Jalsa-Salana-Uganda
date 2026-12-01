import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Maximize2, Play, Radio, Tv, Video } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { LivestreamItem, YouTubeChannelSource, YouTubeVideoEntry } from '../types/platform';

const DEFAULT_CHANNEL: YouTubeChannelSource = {
  name: 'HILL TV (Sami Wa Basri Uganda Dept)',
  handleUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
  liveUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688/live',
  channelId: 'UCj7Lj5MsFVUwqFBli6kAxVw',
  uploadsPlaylistId: 'UUj7Lj5MsFVUwqFBli6kAxVw',
  liveEmbedUrl: 'https://www.youtube.com/embed/live_stream?channel=UCj7Lj5MsFVUwqFBli6kAxVw',
  playlistEmbedUrl: 'https://www.youtube.com/embed/videoseries?list=UUj7Lj5MsFVUwqFBli6kAxVw',
  isLiveNow: false,
  liveVideoId: null,
};

export function LivePage() {
  const { data, editionSlug } = usePlatform();
  const [streams, setStreams] = useState<LivestreamItem[]>([]);
  const [channel, setChannel] = useState<YouTubeChannelSource>(DEFAULT_CHANNEL);
  const [recordedVideos, setRecordedVideos] = useState<YouTubeVideoEntry[]>([]);
  const [selectedStreamId, setSelectedStreamId] = useState<number | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeVideoEntry | null>(null);
  const [playerMode, setPlayerMode] = useState<'live' | 'recorded'>('recorded');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/livestreams?edition=${encodeURIComponent(editionSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const list: LivestreamItem[] = json.livestreams || [];
        const ytChannel: YouTubeChannelSource = json.youtubeChannel || DEFAULT_CHANNEL;
        const videos: YouTubeVideoEntry[] = json.recordedVideos || [];
        setStreams(list);
        setChannel(ytChannel);
        setRecordedVideos(videos);
        if (list.length > 0) setSelectedStreamId(list[0].id);
        if (videos.length > 0) setSelectedVideo(videos[0]);

        const hasLiveAdminStream = list.some((s) => s.status === 'live' && Boolean(s.youtubeVideoId));
        if (ytChannel.isLiveNow || hasLiveAdminStream) {
          setPlayerMode('live');
        } else {
          setPlayerMode('recorded');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editionSlug]);

  const activeStream = streams.find((s) => s.id === selectedStreamId) || streams[0] || null;
  const pdfUrl =
    data?.settings?.site_branding?.programmePdfUrl ||
    '/assets/aistudio/FINAL_JALSA_SALANA_2027_PROGRAMME_b3e6cd6e.pdf';

  const isCurrentlyLive =
    channel.isLiveNow || (activeStream?.status === 'live' && Boolean(activeStream.youtubeVideoId));

  const activeLiveEmbedUrl = activeStream?.youtubeVideoId
    ? `https://www.youtube.com/embed/${activeStream.youtubeVideoId}?rel=0`
    : channel.liveVideoId
    ? `https://www.youtube.com/embed/${channel.liveVideoId}?rel=0`
    : channel.liveEmbedUrl;

  const activeRecordedEmbedUrl = selectedVideo
    ? selectedVideo.embedUrl
    : channel.playlistEmbedUrl;

  const statusText = isCurrentlyLive
    ? 'Live Broadcast Active'
    : playerMode === 'live'
    ? 'Live Broadcast Channel · Scheduled 8th–10th January 2027'
    : 'Recorded Programmes & Convention Archive';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
            Broadcast Portal · {channel.name}
          </p>
          <h1 className="font-display text-4xl font-bold text-[#063C30]">
            Live Streaming & Recorded Programmes
          </h1>
          <p className="text-sm text-[#172A26]/75 max-w-2xl">
            Watch live coverage and recorded programmes from{' '}
            {data?.edition.title || '37th Jalsa Salana Uganda 2027'} exclusively on HILL TV, the
            official online channel of the Sami Wa Basri Uganda Department.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={channel.handleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944] whitespace-nowrap"
          >
            <Radio className="w-3.5 h-3.5 text-[#C5A24F]" />
            <span>Open Hill TV YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {loading ? (
        <div className="aspect-video bg-white rounded-2xl animate-pulse border border-[#063C30]/10" />
      ) : (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden shadow-xs">
          {/* Player Bar */}
          <div className="px-6 py-4 border-b border-[#063C30]/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {isCurrentlyLive && (
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
              )}
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0B5944]">
                {statusText}
              </span>
              <span aria-hidden="true" className="text-[#063C30]/30">·</span>
              <span className="text-xs text-[#172A26]/70">{channel.name}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setPlayerMode('live')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    playerMode === 'live'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#063C30] hover:bg-white'
                  }`}
                >
                  Live Stream
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerMode('recorded')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    playerMode === 'recorded'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#063C30] hover:bg-white'
                  }`}
                >
                  Recorded Programmes ({recordedVideos.length})
                </button>
              </div>

              <a
                href={playerMode === 'live' ? channel.liveUrl : selectedVideo?.url || channel.handleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#0B5944] hover:underline inline-flex items-center gap-1 ml-1 whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Watch on YouTube</span>
              </a>
            </div>
          </div>

          {/* Embedded Player */}
          {playerMode === 'live' ? (
            isCurrentlyLive ? (
              <div className="aspect-video bg-black">
                <iframe
                  src={activeLiveEmbedUrl}
                  title={activeStream?.title || 'Hill TV Live Stream'}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video bg-gradient-to-br from-[#063C30] via-[#0B5944] to-[#172A26] text-[#F7F4EA] flex flex-col items-center justify-center p-8 text-center">
                <Radio className="w-12 h-12 text-[#C5A24F] mb-3" />
                <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                  {activeStream?.title || '37th Jalsa Salana Uganda 2027 — Live on Hill TV'}
                </h2>
                <p className="text-sm text-[#F7F4EA]/80 max-w-xl mt-2 leading-relaxed">
                  No live broadcast is active right now on {channel.name}. Live convention
                  proceedings begin 8th–10th January 2027, or you can watch recorded Jalsa Salana
                  programmes immediately.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setPlayerMode('recorded')}
                    className="px-5 py-2.5 bg-[#C5A24F] hover:bg-[#d3b05d] text-[#063C30] text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Watch Recorded Programmes</span>
                  </button>
                  <a
                    href={channel.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-[#F7F4EA] border border-white/25 text-xs font-semibold rounded-lg inline-flex items-center gap-2"
                  >
                    <span>Open Hill TV Live URL</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )
          ) : (
            <div className="aspect-video bg-black">
              <iframe
                key={activeRecordedEmbedUrl}
                src={activeRecordedEmbedUrl}
                title={selectedVideo?.title || `${channel.name} Recorded Programmes`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#063C30]">
                {playerMode === 'recorded' && selectedVideo
                  ? selectedVideo.title
                  : activeStream?.title || channel.name}
              </h2>
              <p className="text-sm text-[#172A26]/75 mt-1 leading-relaxed">
                {playerMode === 'recorded' && selectedVideo?.publishedAt
                  ? `Recorded programme from ${channel.name} · Published ${new Date(
                      selectedVideo.publishedAt
                    ).toLocaleDateString('en-UG', { dateStyle: 'long' })}`
                  : activeStream?.description ||
                    'Official broadcast source for Jalsa Salana Uganda live proceedings and recorded archives.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Recorded Programmes Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
              Official YouTube Archive
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#063C30] mt-1">
              Recorded Programmes — Hill TV (Sami Wa Basri UG)
            </h2>
          </div>
          <a
            href={`${channel.handleUrl}/streams`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#0B5944] hover:text-[#063C30] inline-flex items-center gap-1.5"
          >
            <span>Browse All Videos & Streams on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {recordedVideos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recordedVideos.map((vid) => {
              const isSelected = playerMode === 'recorded' && selectedVideo?.videoId === vid.videoId;
              return (
                <article
                  key={vid.videoId}
                  className={`bg-white border rounded-2xl overflow-hidden transition-colors flex flex-col ${
                    isSelected
                      ? 'border-[#C5A24F] ring-1 ring-[#C5A24F]'
                      : 'border-[#063C30]/12 hover:border-[#C5A24F]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVideo(vid);
                      setPlayerMode('recorded');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group relative aspect-video bg-[#063C30] overflow-hidden text-left cursor-pointer"
                  >
                    <img
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-[#063C30]/90 text-[#C5A24F] flex items-center justify-center border border-[#C5A24F]/60">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#0B5944] font-medium">
                        {vid.publishedAt
                          ? new Date(vid.publishedAt).toLocaleDateString('en-UG', {
                              dateStyle: 'medium',
                            })
                          : 'Recorded Broadcast'}
                      </p>
                      <h3 className="font-display text-base font-semibold text-[#063C30] mt-1 line-clamp-2">
                        {vid.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#063C30]/10 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVideo(vid);
                          setPlayerMode('recorded');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-semibold text-[#063C30] hover:text-[#0B5944] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5 text-[#C5A24F]" />
                        <span>{isSelected ? 'Now Playing' : 'Play Programme'}</span>
                      </button>
                      <a
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#172A26]/65 hover:text-[#063C30] inline-flex items-center gap-1"
                      >
                        <span>YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#063C30]/12 rounded-2xl p-8 text-center space-y-3">
            <Video className="w-8 h-8 text-[#C5A24F] mx-auto" />
            <p className="text-sm text-[#172A26]/75">
              Recorded programmes from Hill TV (Sami Wa Basri UG) are available directly on the
              official YouTube channel.
            </p>
            <a
              href={channel.handleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg"
            >
              <span>Open @samiwabasriugandatrueislam688</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </section>

      {/* Broadcast Channels & Schedule Card */}
      <div className="bg-[#E7EEE8] border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
            <Tv className="w-4 h-4 text-[#C5A24F]" />
            <span>Official Broadcast Channel</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#063C30]">
            Watch Live Exclusively on HILL TV
          </h2>
          <p className="text-sm text-[#172A26]/80 leading-relaxed">
            Live streams and recorded programmes from Rabwah Farm, Kyantamba (8th–10th January
            2027) are broadcast exclusively on HILL TV, the official online channel of the Sami Wa
            Basri Uganda Department.
          </p>
        </div>
        <div className="flex flex-wrap md:justify-end gap-3">
          <a
            href={channel.handleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944]"
          >
            <span>Open HILL TV YouTube Channel</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-white text-[#063C30] border border-[#063C30]/15 text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#F7F4EA]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Programme PDF</span>
          </a>
        </div>
      </div>
    </div>
  );
}
