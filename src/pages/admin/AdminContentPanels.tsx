import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

interface PanelProps {
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
  editionId: number;
  onRefreshBootstrap: () => Promise<void>;
  notify: (msg: string) => void;
}

export function ProgrammeAdminPanel({ apiFetch, editionId, onRefreshBootstrap, notify }: PanelProps) {
  const [sessions, setSessions] = useState<Array<{
    id: number;
    dayNumber: number;
    dayLabel: string;
    startTime: string;
    endTime: string;
    title: string;
    category: string;
    venueHall: string;
    speakerName: string | null;
    isHighlighted: boolean;
  }>>([]);
  const [form, setForm] = useState({
    dayNumber: 1,
    dayLabel: 'Day 1',
    sessionDate: '',
    startTime: '09:00',
    endTime: '10:30',
    title: '',
    category: 'Keynote Address',
    venueHall: 'Main Pavilion',
    speakerName: '',
    description: '',
    isHighlighted: true,
  });

  const load = async () => {
    const res = await apiFetch(`/api/admin/programme?editionId=${editionId}`);
    if (res.ok) {
      const json = await res.json();
      setSessions(json.sessions || []);
    }
  };

  useEffect(() => {
    load();
  }, [editionId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/programme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, editionId }),
    });
    if (res.ok) {
      notify('Programme session published.');
      setForm({ ...form, title: '', description: '', speakerName: '' });
      load();
      onRefreshBootstrap();
    }
  };

  const handleDelete = async (id: number) => {
    const res = await apiFetch(`/api/admin/programme/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('Session removed.');
      load();
      onRefreshBootstrap();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#063C30]">Add Programme Session</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="number"
            min={1}
            max={7}
            value={form.dayNumber}
            onChange={(e) => setForm({ ...form, dayNumber: Number(e.target.value), dayLabel: `Day ${e.target.value}` })}
            placeholder="Day #"
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            placeholder="Start (e.g. 09:00)"
            required
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            placeholder="End (e.g. 10:30)"
            required
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Session Title"
            required
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg sm:col-span-2"
          />
          <input
            type="text"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Category"
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={form.speakerName}
            onChange={(e) => setForm({ ...form, speakerName: e.target.value })}
            placeholder="Approved Speaker Name (optional)"
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={form.venueHall}
            onChange={(e) => setForm({ ...form, venueHall: e.target.value })}
            placeholder="Hall / Pavilion"
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <label className="flex items-center gap-2 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isHighlighted}
              onChange={(e) => setForm({ ...form, isHighlighted: e.target.checked })}
            />
            <span>Feature on Homepage</span>
          </label>
        </div>
        <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg cursor-pointer">
          Publish Session
        </button>
      </form>

      <div className="bg-white border border-[#063C30]/12 rounded-xl divide-y divide-[#063C30]/10">
        {sessions.length === 0 ? (
          <p className="p-6 text-xs text-[#172A26]/65">No programme sessions added yet.</p>
        ) : (
          sessions.map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-medium text-[#0B5944]">
                  {s.dayLabel} · <span className="font-mono">{s.startTime}–{s.endTime}</span> · {s.venueHall}
                </p>
                <p className="font-display text-base font-semibold text-[#063C30]">{s.title}</p>
              </div>
              <button
                onClick={() => handleDelete(s.id)}
                className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                aria-label="Delete session"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SpeakersAdminPanel({ apiFetch, editionId, onRefreshBootstrap, notify }: PanelProps) {
  const [list, setList] = useState<Array<{ id: number; fullName: string; officialTitle: string; sessionTopic: string | null }>>([]);
  const [form, setForm] = useState({
    fullName: '',
    officialTitle: '',
    organization: '',
    sessionTopic: '',
    biography: '',
    photoUrl: '',
  });

  const load = async () => {
    const res = await apiFetch('/api/admin/speakers');
    if (res.ok) {
      const json = await res.json();
      setList(json.speakers || []);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/speakers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, editionId, isPublished: true }),
    });
    if (res.ok) {
      notify('Speaker profile published.');
      setForm({ fullName: '', officialTitle: '', organization: '', sessionTopic: '', biography: '', photoUrl: '' });
      load();
      onRefreshBootstrap();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4 text-xs">
        <h3 className="font-display text-lg font-semibold text-[#063C30]">Add Approved Speaker</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            required
            placeholder="Official Title"
            value={form.officialTitle}
            onChange={(e) => setForm({ ...form, officialTitle: e.target.value })}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            placeholder="Session Topic"
            value={form.sessionTopic}
            onChange={(e) => setForm({ ...form, sessionTopic: e.target.value })}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            placeholder="Photo URL (optional)"
            value={form.photoUrl}
            onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Official Biography"
          value={form.biography}
          onChange={(e) => setForm({ ...form, biography: e.target.value })}
          className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
        />
        <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">
          Publish Speaker
        </button>
      </form>

      <div className="bg-white border border-[#063C30]/12 rounded-xl divide-y divide-[#063C30]/10">
        {list.length === 0 ? (
          <p className="p-6 text-xs text-[#172A26]/65">No approved speakers added yet.</p>
        ) : (
          list.map((sp) => (
            <div key={sp.id} className="p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-display text-base font-semibold text-[#063C30]">{sp.fullName}</p>
                <p className="text-[#0B5944]">{sp.officialTitle}</p>
              </div>
              <button
                onClick={async () => {
                  await apiFetch(`/api/admin/speakers/${sp.id}`, { method: 'DELETE' });
                  load();
                  onRefreshBootstrap();
                }}
                className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function VenueAdminPanel({ apiFetch, editionId, onRefreshBootstrap, notify }: PanelProps) {
  const [venues, setVenues] = useState<Array<{ id: number; name: string; address: string; latitude: string | null; longitude: string | null }>>([]);
  const [venueForm, setVenueForm] = useState({ name: '', address: '', city: 'Kiboga District', latitude: '', longitude: '', directionsSummary: '', transportInfo: '', parkingInfo: '' });

  const load = async () => {
    const vRes = await apiFetch('/api/admin/venues');
    if (vRes.ok) setVenues((await vRes.json()).venues || []);
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await apiFetch('/api/admin/venues', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...venueForm, editionId, isPrimary: true, isPublished: true }),
          });
          if (res.ok) {
            notify('Official venue coordinates published.');
            setVenueForm({ name: '', address: '', city: 'Kiboga District', latitude: '', longitude: '', directionsSummary: '', transportInfo: '', parkingInfo: '' });
            load();
            onRefreshBootstrap();
          }
        }}
        className="bg-white border border-[#063C30]/12 rounded-xl p-5 space-y-3 text-xs"
      >
        <h3 className="font-display text-lg font-semibold text-[#063C30]">Set Official Venue & Map Pin</h3>
        <input type="text" required placeholder="Venue Name" value={venueForm.name} onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
        <input type="text" required placeholder="Street / Area Address" value={venueForm.address} onChange={(e) => setVenueForm({ ...venueForm, address: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
        <div className="grid grid-cols-2 gap-2">
          <input type="text" placeholder="Latitude (e.g. 0.9160)" value={venueForm.latitude} onChange={(e) => setVenueForm({ ...venueForm, latitude: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <input type="text" placeholder="Longitude (e.g. 31.7830)" value={venueForm.longitude} onChange={(e) => setVenueForm({ ...venueForm, longitude: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
        </div>
        <textarea rows={2} placeholder="Directions & Transport Guidance" value={venueForm.directionsSummary} onChange={(e) => setVenueForm({ ...venueForm, directionsSummary: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
        <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Publish Venue</button>
      </form>

      <div className="bg-white border border-[#063C30]/12 rounded-xl divide-y divide-[#063C30]/10">
        {venues.map((v) => (
          <div key={v.id} className="p-4 flex items-center justify-between text-xs">
            <div>
              <p className="font-display text-base text-[#063C30]">{v.name}</p>
              <p className="text-[#172A26]/70">{v.address}</p>
            </div>
            <button onClick={async () => { await apiFetch(`/api/admin/venues/${v.id}`, { method: 'DELETE' }); load(); onRefreshBootstrap(); }} className="p-1.5 text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MediaCommsAdminPanel({ apiFetch, editionId, onRefreshBootstrap, notify }: PanelProps) {
  const [streams, setStreams] = useState<Array<{ id: number; channelName: string; title: string; status: string; youtubeUrl: string | null }>>([]);
  const [media, setMedia] = useState<Array<{ id: number; title: string; category: string; eventYear: number }>>([]);
  const [articles, setArticles] = useState<Array<{ id: number; title: string; category: string }>>([]);
  const [anns, setAnns] = useState<Array<{ id: number; title: string; message: string; isBanner: boolean }>>([]);

  const [streamForm, setStreamForm] = useState({ channelName: 'Main Pavilion Feed', title: '', youtubeUrl: '', status: 'live', description: '' });
  const [mediaForm, setMediaForm] = useState({ title: '', url: '', category: 'Architecture', eventYear: 2027, mediaType: 'photo' });
  const [newsForm, setNewsForm] = useState({ title: '', category: 'Announcement', summary: '', content: '', coverImageUrl: '' });
  const [annForm, setAnnForm] = useState({ title: '', message: '', linkLabel: '', linkUrl: '', isBanner: true });

  const load = async () => {
    const [sRes, gRes, nRes] = await Promise.all([
      apiFetch('/api/admin/livestreams'),
      apiFetch('/api/admin/gallery'),
      apiFetch('/api/admin/news'),
    ]);
    if (sRes.ok) setStreams((await sRes.json()).livestreams || []);
    if (gRes.ok) setMedia((await gRes.json()).media || []);
    if (nRes.ok) {
      const nJson = await nRes.json();
      setArticles(nJson.articles || []);
      setAnns(nJson.announcements || []);
    }
  };
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-8">
      {/* Livestreams */}
      <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4 text-xs">
        <h3 className="font-display text-lg font-semibold text-[#063C30]">Livestream Channels & YouTube Feed</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiFetch('/api/admin/livestreams', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...streamForm, editionId, isPrimary: true, isPublished: true }),
            });
            if (res.ok) {
              notify('Livestream channel added.');
              setStreamForm({ channelName: 'Main Pavilion Feed', title: '', youtubeUrl: '', status: 'live', description: '' });
              load();
              onRefreshBootstrap();
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input type="text" required placeholder="Channel Name" value={streamForm.channelName} onChange={(e) => setStreamForm({ ...streamForm, channelName: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <input type="text" required placeholder="Broadcast Title" value={streamForm.title} onChange={(e) => setStreamForm({ ...streamForm, title: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <input type="text" placeholder="YouTube URL or Video ID" value={streamForm.youtubeUrl} onChange={(e) => setStreamForm({ ...streamForm, youtubeUrl: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <select value={streamForm.status} onChange={(e) => setStreamForm({ ...streamForm, status: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg">
            <option value="live">Live Now</option>
            <option value="upcoming">Upcoming</option>
            <option value="offline">Offline</option>
            <option value="recorded">Recorded</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg sm:col-span-4 w-fit cursor-pointer">Save Livestream Channel</button>
        </form>

        <div className="divide-y divide-[#063C30]/10">
          {streams.map((st) => (
            <div key={st.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#063C30]">{st.title}</p>
                <p className="text-[#172A26]/60">{st.channelName} · {st.youtubeUrl || 'No URL set'}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={st.status}
                  onChange={async (e) => {
                    await apiFetch(`/api/admin/livestreams/${st.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ status: e.target.value }),
                    });
                    notify('Livestream status updated.');
                    load();
                    onRefreshBootstrap();
                  }}
                  className="px-2 py-1 bg-[#F7F4EA] border border-[#063C30]/15 rounded"
                >
                  <option value="live">Live</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="offline">Offline</option>
                  <option value="recorded">Recorded</option>
                </select>
                <button onClick={async () => { await apiFetch(`/api/admin/livestreams/${st.id}`, { method: 'DELETE' }); load(); onRefreshBootstrap(); }} className="p-1 text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Announcements & News */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#063C30]">Top Banner & Announcements</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch('/api/admin/announcements', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...annForm, editionId, isPublished: true }),
              });
              if (res.ok) {
                notify('Announcement published.');
                setAnnForm({ title: '', message: '', linkLabel: '', linkUrl: '', isBanner: true });
                load();
                onRefreshBootstrap();
              }
            }}
            className="space-y-3"
          >
            <input type="text" required placeholder="Announcement Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <textarea rows={2} required placeholder="Message" value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={annForm.isBanner} onChange={(e) => setAnnForm({ ...annForm, isBanner: e.target.checked })} />
              <span>Display in Top Announcement Bar</span>
            </label>
            <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Publish Announcement</button>
          </form>
          <div className="divide-y divide-[#063C30]/10">
            {anns.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#063C30]">{a.title}</p>
                  <p className="text-[#172A26]/70">{a.message}</p>
                </div>
                <button onClick={async () => { await apiFetch(`/api/admin/announcements/${a.id}`, { method: 'DELETE' }); load(); onRefreshBootstrap(); }} className="p-1 text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#063C30]">News Articles & Gallery</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch('/api/admin/news', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newsForm, editionId, isPublished: true }),
              });
              if (res.ok) {
                notify('News article published.');
                setNewsForm({ title: '', category: 'Announcement', summary: '', content: '', coverImageUrl: '' });
                load();
                onRefreshBootstrap();
              }
            }}
            className="space-y-3"
          >
            <input type="text" required placeholder="Article Headline" value={newsForm.title} onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <input type="text" required placeholder="Summary" value={newsForm.summary} onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <textarea rows={3} required placeholder="Full Content" value={newsForm.content} onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Publish Article</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch('/api/admin/gallery', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...mediaForm, editionId, isPublished: true }),
              });
              if (res.ok) {
                notify('Gallery item added.');
                setMediaForm({ title: '', url: '', category: 'Architecture', eventYear: 2027, mediaType: 'photo' });
                load();
                onRefreshBootstrap();
              }
            }}
            className="pt-4 border-t border-[#063C30]/10 space-y-2"
          >
            <p className="font-semibold text-[#063C30]">Add Gallery Photo / Video URL</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required placeholder="Title" value={mediaForm.title} onChange={(e) => setMediaForm({ ...mediaForm, title: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
              <input type="text" required placeholder="Image/Video URL" value={mediaForm.url} onChange={(e) => setMediaForm({ ...mediaForm, url: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            </div>
            <button type="submit" className="px-4 py-2 bg-[#E7EEE8] text-[#063C30] font-semibold rounded-lg cursor-pointer">Add Media Asset</button>
          </form>

          <div className="text-[11px] text-[#172A26]/70">
            Active articles: {articles.length} · Gallery assets: {media.length}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LanguagesSettingsAdminPanel({
  apiFetch,
  onRefreshBootstrap,
  notify,
  mode,
}: {
  apiFetch: PanelProps['apiFetch'];
  onRefreshBootstrap: PanelProps['onRefreshBootstrap'];
  notify: PanelProps['notify'];
  mode: 'languages' | 'enquiries' | 'settings' | 'audit';
}) {
  const [langs, setLangs] = useState<Array<{ id: number; code: string; name: string; nativeName: string; direction: string }>>([]);
  const [trans, setTrans] = useState<Array<{ id: number; languageCode: string; namespace: string; key: string; value: string; isReviewed: boolean; isPublished: boolean }>>([]);
  const [enquiries, setEnquiries] = useState<Array<{ id: number; fullName: string; email: string; subject: string; message: string; status: string }>>([]);
  const [audit, setAudit] = useState<Array<{ id: number; actorEmail: string; actorRole: string; action: string; resourceType: string; createdAt: string }>>([]);

  const [newLang, setNewLang] = useState({ code: '', name: '', nativeName: '', direction: 'ltr' });
  const [newTrans, setNewTrans] = useState({ languageCode: 'lg', namespace: 'nav', key: '', value: '', isReviewed: false, isPublished: false });

  const [branding, setBranding] = useState<Record<string, string>>({});
  const [contact, setContact] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (mode === 'languages') {
      apiFetch('/api/admin/languages').then(async (r) => {
        if (r.ok) {
          const j = await r.json();
          setLangs(j.languages || []);
          setTrans(j.translations || []);
        }
      });
    } else if (mode === 'enquiries') {
      apiFetch('/api/admin/enquiries').then(async (r) => {
        if (r.ok) setEnquiries((await r.json()).enquiries || []);
      });
    } else if (mode === 'settings') {
      apiFetch('/api/admin/settings').then(async (r) => {
        if (r.ok) {
          const s = (await r.json()).settings || {};
          setBranding(s.site_branding || {});
          setContact(s.contact_info || {});
        }
      });
    } else if (mode === 'audit') {
      apiFetch('/api/admin/audit-logs').then(async (r) => {
        if (r.ok) setAudit((await r.json()).logs || []);
      });
    }
  }, [mode]);

  if (mode === 'languages') {
    return (
      <div className="space-y-6 text-xs">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiFetch('/api/admin/languages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newLang),
            });
            if (res.ok) {
              notify('Language added.');
              setNewLang({ code: '', name: '', nativeName: '', direction: 'ltr' });
              const j = await (await apiFetch('/api/admin/languages')).json();
              setLangs(j.languages || []);
              onRefreshBootstrap();
            }
          }}
          className="bg-white border border-[#063C30]/12 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-center"
        >
          <input type="text" required placeholder="Code (e.g. fr)" value={newLang.code} onChange={(e) => setNewLang({ ...newLang, code: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <input type="text" required placeholder="Name (French)" value={newLang.name} onChange={(e) => setNewLang({ ...newLang, name: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <input type="text" required placeholder="Native Name" value={newLang.nativeName} onChange={(e) => setNewLang({ ...newLang, nativeName: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <select value={newLang.direction} onChange={(e) => setNewLang({ ...newLang, direction: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg">
            <option value="ltr">LTR</option>
            <option value="rtl">RTL</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Add Language</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiFetch('/api/admin/translations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newTrans),
            });
            if (res.ok) {
              notify('Translation saved.');
              setNewTrans({ ...newTrans, key: '', value: '' });
              const j = await (await apiFetch('/api/admin/languages')).json();
              setTrans(j.translations || []);
              onRefreshBootstrap();
            }
          }}
          className="bg-white border border-[#063C30]/12 rounded-xl p-5 space-y-3"
        >
          <h3 className="font-display text-base font-semibold text-[#063C30]">
            Add / Update Translation (Unreviewed strings remain hidden until approved)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select value={newTrans.languageCode} onChange={(e) => setNewTrans({ ...newTrans, languageCode: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg">
              {langs.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <input type="text" required placeholder="Namespace (nav/cta/hero)" value={newTrans.namespace} onChange={(e) => setNewTrans({ ...newTrans, namespace: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <input type="text" required placeholder="Key (e.g. heading)" value={newTrans.key} onChange={(e) => setNewTrans({ ...newTrans, key: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
            <input type="text" required placeholder="Translated Value" value={newTrans.value} onChange={(e) => setNewTrans({ ...newTrans, value: e.target.value })} className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={newTrans.isReviewed} onChange={(e) => setNewTrans({ ...newTrans, isReviewed: e.target.checked, isPublished: e.target.checked })} />
              <span>Mark Reviewed & Publish</span>
            </label>
            <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Save Translation</button>
          </div>
        </form>

        <div className="bg-white border border-[#063C30]/12 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#063C30]/10 bg-[#F7F4EA]">
                <th className="py-2.5 px-4">Lang</th>
                <th className="py-2.5 px-4">Key</th>
                <th className="py-2.5 px-4">Value</th>
                <th className="py-2.5 px-4">Review Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#063C30]/10">
              {trans.map((tr) => (
                <tr key={tr.id}>
                  <td className="py-2.5 px-4 font-mono">{tr.languageCode}</td>
                  <td className="py-2.5 px-4 font-mono">{tr.namespace}.{tr.key}</td>
                  <td className="py-2.5 px-4">{tr.value}</td>
                  <td className="py-2.5 px-4">
                    {tr.isReviewed && tr.isPublished ? 'Reviewed & Published' : 'Draft / Unreviewed'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      onClick={async () => {
                        await apiFetch(`/api/admin/translations/${tr.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ isReviewed: !tr.isReviewed, isPublished: !tr.isReviewed }),
                        });
                        const j = await (await apiFetch('/api/admin/languages')).json();
                        setTrans(j.translations || []);
                        onRefreshBootstrap();
                      }}
                      className="px-2.5 py-1 bg-[#E7EEE8] text-[#063C30] rounded cursor-pointer"
                    >
                      {tr.isReviewed ? 'Unpublish' : 'Approve & Publish'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'enquiries') {
    return (
      <div className="bg-white border border-[#063C30]/12 rounded-xl divide-y divide-[#063C30]/10 text-xs">
        {enquiries.length === 0 ? (
          <p className="p-6 text-[#172A26]/65">No contact enquiries received yet.</p>
        ) : (
          enquiries.map((enq) => (
            <div key={enq.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-semibold text-[#063C30]">{enq.subject}</p>
                <p className="text-[#0B5944]">{enq.fullName} ({enq.email})</p>
                <p className="text-[#172A26]/80">{enq.message}</p>
              </div>
              <select
                value={enq.status}
                onChange={async (e) => {
                  await apiFetch(`/api/admin/enquiries/${enq.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: e.target.value }),
                  });
                  notify('Enquiry status updated.');
                  setEnquiries((prev) => prev.map((p) => (p.id === enq.id ? { ...p, status: e.target.value } : p)));
                }}
                className="px-3 py-1.5 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg shrink-0"
              >
                <option value="new">New</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          ))
        )}
      </div>
    );
  }

  if (mode === 'settings') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiFetch('/api/admin/settings/site_branding', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ value: branding }),
            });
            if (res.ok) {
              notify('Website branding saved.');
              onRefreshBootstrap();
            }
          }}
          className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-3"
        >
          <h3 className="font-display text-lg font-semibold text-[#063C30]">Official Branding & Logo</h3>
          <label className="block font-medium">Platform Name</label>
          <input type="text" value={branding.platformName || ''} onChange={(e) => setBranding({ ...branding, platformName: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <label className="block font-medium">Official Logo Image URL (supplied by organisers)</label>
          <input type="text" value={branding.officialLogoUrl || ''} onChange={(e) => setBranding({ ...branding, officialLogoUrl: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <label className="block font-medium">Downloadable Programme PDF URL</label>
          <input type="text" value={branding.programmePdfUrl || ''} onChange={(e) => setBranding({ ...branding, programmePdfUrl: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Save Branding</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await apiFetch('/api/admin/settings/contact_info', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ value: contact }),
            });
            if (res.ok) {
              notify('Official contact settings saved.');
              onRefreshBootstrap();
            }
          }}
          className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-3"
        >
          <h3 className="font-display text-lg font-semibold text-[#063C30]">Official Contact Details</h3>
          <label className="block font-medium">Official Email</label>
          <input type="text" value={String(contact.email || '')} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <label className="block font-medium">Official Telephone</label>
          <input type="text" value={String(contact.phone || '')} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <label className="block font-medium">Official Location</label>
          <input type="text" value={String(contact.location || '')} onChange={(e) => setContact({ ...contact, location: e.target.value })} className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg" />
          <button type="submit" className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] font-semibold rounded-lg cursor-pointer">Save Contact Info</button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#063C30]/12 rounded-xl overflow-x-auto text-xs">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[#063C30]/10 bg-[#F7F4EA]">
            <th className="py-2.5 px-4">Timestamp</th>
            <th className="py-2.5 px-4">Administrator</th>
            <th className="py-2.5 px-4">Role</th>
            <th className="py-2.5 px-4">Action</th>
            <th className="py-2.5 px-4">Resource</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#063C30]/10">
          {audit.map((l) => (
            <tr key={l.id}>
              <td className="py-2.5 px-4 font-mono">{new Date(l.createdAt).toLocaleString()}</td>
              <td className="py-2.5 px-4">{l.actorEmail}</td>
              <td className="py-2.5 px-4">{l.actorRole}</td>
              <td className="py-2.5 px-4 font-mono font-semibold text-[#063C30]">{l.action}</td>
              <td className="py-2.5 px-4">{l.resourceType}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
