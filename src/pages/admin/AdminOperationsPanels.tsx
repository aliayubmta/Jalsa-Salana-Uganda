import React, { useEffect, useState } from 'react';
import { Download, Plus, QrCode, Search, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { EventEdition } from '../../types/platform';

interface ApiProps {
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
  editionId: number;
  editions: EventEdition[];
  onRefreshBootstrap: () => Promise<void>;
  notify: (msg: string) => void;
}

interface RegistrationRow {
  id: number;
  referenceCode: string;
  registrationType: string;
  participantScope: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  cityRegion: string | null;
  familyMembers: Array<{ fullName: string; relationship: string }>;
  accommodationRequired: boolean;
  accommodationPreference: string | null;
  accessibilityNeeds: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

export function RegistrationsPanel({ apiFetch, editionId, notify }: ApiProps) {
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

  const load = async () => {
    setLoading(true);
    const res = await apiFetch(`/api/admin/registrations?editionId=${editionId}`);
    if (res.ok) {
      const json = await res.json();
      setRows(json.registrations || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [editionId]);

  const updateStatus = async (id: number, status: string, notes?: string) => {
    const res = await apiFetch(`/api/admin/registrations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, ...(notes !== undefined ? { adminNotes: notes } : {}) }),
    });
    if (res.ok) {
      notify(`Registration updated to ${status}.`);
      load();
      if (selected?.id === id) {
        const j = await res.json();
        setSelected(j.registration);
      }
    }
  };

  const handleExportCsv = async () => {
    const res = await apiFetch(`/api/admin/registrations/export?editionId=${editionId}`);
    if (!res.ok) return notify('Export failed or permission denied.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalsa-uganda-registrations-edition-${editionId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = rows.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.referenceCode.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#0B5944] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ref, email, country..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-[#063C30]/15 rounded-lg w-64"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#063C30]/15 rounded-lg"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <button
          onClick={handleExportCsv}
          className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 hover:bg-[#0B5944] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="bg-white border border-[#063C30]/12 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#063C30]/10 bg-[#F7F4EA] text-[#063C30]">
              <th className="py-3 px-4 font-semibold">Reference</th>
              <th className="py-3 px-4 font-semibold">Participant</th>
              <th className="py-3 px-4 font-semibold">Type / Scope</th>
              <th className="py-3 px-4 font-semibold">Country</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#063C30]/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#172A26]/60">
                  Loading participant records...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#172A26]/60">
                  No registrations found.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#F7F4EA]/60">
                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#063C30]">
                    {r.referenceCode}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#063C30]">{r.fullName}</div>
                    <div className="text-[#172A26]/60">{r.email}</div>
                  </td>
                  <td className="py-3 px-4 capitalize">
                    {r.registrationType} · {r.participantScope}
                    {r.familyMembers?.length > 0 && (
                      <span className="text-[#0B5944]"> (+{r.familyMembers.length})</span>
                    )}
                  </td>
                  <td className="py-3 px-4">{r.country}</td>
                  <td className="py-3 px-4 capitalize font-medium text-[#0B5944]">{r.status}</td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    {r.status !== 'confirmed' && r.status !== 'checked_in' && (
                      <button
                        onClick={() => updateStatus(r.id, 'confirmed')}
                        className="px-2.5 py-1 bg-[#063C30] text-[#F7F4EA] rounded hover:bg-[#0B5944] cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSelected(r);
                        setAdminNotes(r.adminNotes || '');
                      }}
                      className="px-2.5 py-1 bg-[#E7EEE8] text-[#063C30] rounded hover:bg-[#d7e3d9] cursor-pointer"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="bg-white border border-[#C5A24F]/50 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-[#0B5944]">{selected.referenceCode}</p>
              <h3 className="font-display text-xl font-semibold text-[#063C30]">
                {selected.fullName}
              </h3>
              <p className="text-xs text-[#172A26]/70">
                {selected.email} · {selected.phone} · {selected.country}{' '}
                {selected.cityRegion ? `(${selected.cityRegion})` : ''}
              </p>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="text-xs text-[#0B5944] underline cursor-pointer"
            >
              Close
            </button>
          </div>

          {selected.familyMembers?.length > 0 && (
            <div className="bg-[#F7F4EA] rounded-lg p-3 text-xs">
              <strong className="block text-[#063C30] mb-1">Accompanying Family Members</strong>
              {selected.familyMembers.map((fm, i) => (
                <div key={i}>
                  · {fm.fullName} ({fm.relationship})
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[#172A26]/60">Accommodation Required:</span>{' '}
              <strong>{selected.accommodationRequired ? 'Yes' : 'No'}</strong>
              {selected.accommodationPreference && ` (${selected.accommodationPreference})`}
            </div>
            <div>
              <span className="text-[#172A26]/60">Accessibility Needs:</span>{' '}
              <strong>{selected.accessibilityNeeds || 'None reported'}</strong>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#063C30]">Administrator Notes</label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
            <div className="flex flex-wrap gap-2">
              {(['confirmed', 'pending', 'waitlisted', 'cancelled'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => updateStatus(selected.id, st, adminNotes)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#063C30]/20 hover:bg-[#063C30] hover:text-[#F7F4EA] capitalize cursor-pointer"
                >
                  Set {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CheckInPanel({ apiFetch, notify }: { apiFetch: ApiProps['apiFetch']; notify: ApiProps['notify'] }) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<RegistrationRow | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const verify = async (markCheckedIn: boolean) => {
    setErr(null);
    const res = await apiFetch('/api/admin/checkin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.trim(), markCheckedIn }),
    });
    const json = await res.json();
    if (!res.ok) {
      setResult(null);
      setErr(json.error || 'Verification failed.');
      return;
    }
    setResult(json.registration);
    if (markCheckedIn) {
      notify(`${json.registration.referenceCode} checked in successfully.`);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#063C30]">
          <QrCode className="w-5 h-5 text-[#C5A24F]" />
          <span>QR Pass & Reference Verification</span>
        </div>
        <p className="text-xs text-[#172A26]/75">
          Enter or paste a participant&rsquo;s reference code (e.g. JSU-2027-A1B2C3) or scanned QR
          token string.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="JSU-2027-XXXXXX or QR token"
            className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <button
            onClick={() => verify(false)}
            disabled={!code.trim()}
            className="px-4 py-2.5 bg-[#E7EEE8] text-[#063C30] text-xs font-semibold rounded-lg hover:bg-[#d5e2d7] disabled:opacity-50 cursor-pointer"
          >
            Lookup
          </button>
          <button
            onClick={() => verify(true)}
            disabled={!code.trim()}
            className="px-4 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg hover:bg-[#0B5944] disabled:opacity-50 cursor-pointer"
          >
            Verify & Check In
          </button>
        </div>
        {err && <p className="text-xs text-red-700">{err}</p>}
      </div>

      {result && (
        <div className="bg-white border border-[#C5A24F]/50 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm font-bold text-[#063C30]">{result.referenceCode}</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5944] capitalize">
              <CheckCircle2 className="w-4 h-4" />
              {result.status}
            </span>
          </div>
          <h3 className="font-display text-2xl font-semibold text-[#063C30]">{result.fullName}</h3>
          <p className="text-xs text-[#172A26]/75">
            {result.registrationType} · {result.participantScope} · {result.country}
            {result.familyMembers?.length > 0 && ` (+${result.familyMembers.length} family members)`}
          </p>
          {result.status !== 'checked_in' && (
            <button
              onClick={() => verify(true)}
              className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg hover:bg-[#0B5944] cursor-pointer"
            >
              Confirm Check-In Now
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function EditionsPanel({ apiFetch, editions, onRefreshBootstrap, notify }: ApiProps) {
  const [selected, setSelected] = useState<EventEdition>(editions[0]);
  const [newYear, setNewYear] = useState(2028);
  const [newTitle, setNewTitle] = useState('Jalsa Salana Uganda 2028');

  useEffect(() => {
    if (editions.length > 0 && (!selected || !editions.find((e) => e.id === selected.id))) {
      setSelected(editions[0]);
    }
  }, [editions]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch(`/api/admin/editions/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: selected.title,
        subtitle: selected.subtitle,
        tagline: selected.tagline,
        datesAnnounced: selected.datesAnnounced,
        startDate: selected.startDate,
        endDate: selected.endDate,
        timezone: selected.timezone,
        venueAnnounced: selected.venueAnnounced,
        venueSummary: selected.venueSummary,
        durationText: selected.durationText,
        registrationOpen: selected.registrationOpen,
        allowFamilyRegistration: selected.allowFamilyRegistration,
        mandatoryFields: selected.mandatoryFields,
        isCurrent: selected.isCurrent,
      }),
    });
    if (res.ok) {
      notify('Edition settings updated.');
      await onRefreshBootstrap();
    }
  };

  const handleCreateEdition = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/editions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: String(newYear),
        year: newYear,
        title: newTitle,
        subtitle: 'A Gathering of Faith, Unity & Spiritual Enlightenment',
        tagline:
          'An annual spiritual gathering dedicated to strengthening faith, fostering brotherhood, increasing religious knowledge and inspiring service to humanity.',
        description: `Annual convention of the Ahmadiyya Muslim Community in Uganda (${newYear}).`,
        datesAnnounced: false,
        venueAnnounced: false,
      }),
    });
    if (res.ok) {
      notify(`Created ${newTitle} edition.`);
      await onRefreshBootstrap();
    }
  };

  if (!selected) return null;

  const fieldOptions = ['fullName', 'email', 'phone', 'country', 'cityRegion'];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {editions.map((ed) => (
          <button
            key={ed.id}
            onClick={() => setSelected(ed)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              selected.id === ed.id
                ? 'bg-[#063C30] text-[#F7F4EA] border-[#063C30]'
                : 'bg-white text-[#063C30] border-[#063C30]/15'
            }`}
          >
            {ed.title} {ed.isCurrent ? '(Current)' : ''}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-5">
        <h3 className="font-display text-xl font-semibold text-[#063C30]">
          Configure {selected.title}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Edition Title</label>
            <input
              type="text"
              value={selected.title}
              onChange={(e) => setSelected({ ...selected, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Timezone</label>
            <input
              type="text"
              value={selected.timezone}
              onChange={(e) => setSelected({ ...selected, timezone: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Venue Summary</label>
            <input
              type="text"
              value={selected.venueSummary}
              onChange={(e) => setSelected({ ...selected, venueSummary: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Event Duration Text</label>
            <input
              type="text"
              value={selected.durationText}
              onChange={(e) => setSelected({ ...selected, durationText: e.target.value })}
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Official Start Date & Time</label>
            <input
              type="datetime-local"
              value={selected.startDate ? selected.startDate.slice(0, 16) : ''}
              onChange={(e) =>
                setSelected({
                  ...selected,
                  startDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Official End Date & Time</label>
            <input
              type="datetime-local"
              value={selected.endDate ? selected.endDate.slice(0, 16) : ''}
              onChange={(e) =>
                setSelected({
                  ...selected,
                  endDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.datesAnnounced}
              onChange={(e) => setSelected({ ...selected, datesAnnounced: e.target.checked })}
            />
            <span>Publish Official Dates & Activate Countdown</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.registrationOpen}
              onChange={(e) => setSelected({ ...selected, registrationOpen: e.target.checked })}
            />
            <span>Registration Open</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.allowFamilyRegistration}
              onChange={(e) =>
                setSelected({ ...selected, allowFamilyRegistration: e.target.checked })
              }
            />
            <span>Allow Family Registrations</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.isCurrent}
              onChange={(e) => setSelected({ ...selected, isCurrent: e.target.checked })}
            />
            <span>Set as Current Active Edition</span>
          </label>
        </div>

        <div>
          <p className="text-xs font-medium text-[#063C30] mb-2">Mandatory Registration Fields</p>
          <div className="flex flex-wrap gap-3 text-xs">
            {fieldOptions.map((f) => {
              const checked = selected.mandatoryFields.includes(f);
              return (
                <label key={f} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selected.mandatoryFields, f]
                        : selected.mandatoryFields.filter((x) => x !== f);
                      setSelected({ ...selected, mandatoryFields: next });
                    }}
                  />
                  <span className="font-mono">{f}</span>
                </label>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg hover:bg-[#0B5944] cursor-pointer"
        >
          Save Edition Settings
        </button>
      </form>

      {/* Create Future Annual Edition */}
      <form
        onSubmit={handleCreateEdition}
        className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-semibold text-[#063C30]">
          Create Future Annual Edition
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="number"
            value={newYear}
            onChange={(e) => setNewYear(Number(e.target.value))}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg sm:col-span-2"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#E7EEE8] text-[#063C30] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 hover:bg-[#d7e3d9] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Edition</span>
        </button>
      </form>
    </div>
  );
}

export function VolunteersPanel({ apiFetch, notify }: { apiFetch: ApiProps['apiFetch']; notify: ApiProps['notify'] }) {
  const [vols, setVols] = useState<Array<{
    id: number;
    fullName: string;
    email: string;
    phone: string;
    country: string;
    availability: string;
    departmentId: number | null;
    assignedDepartmentId: number | null;
    status: string;
    skills: string | null;
  }>>([]);
  const [depts, setDepts] = useState<Array<{ id: number; name: string }>>([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/volunteers');
    if (res.ok) {
      const json = await res.json();
      setVols(json.volunteers || []);
      setDepts(json.departments || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateVolunteer = async (id: number, status: string, assignedDepartmentId?: number | null) => {
    const res = await apiFetch(`/api/admin/volunteers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, assignedDepartmentId }),
    });
    if (res.ok) {
      notify('Volunteer record updated.');
      load();
    }
  };

  const deptName = (id: number | null) => depts.find((d) => d.id === id)?.name || 'Unassigned';

  return (
    <div className="bg-white border border-[#063C30]/12 rounded-xl overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#063C30]/10 bg-[#F7F4EA] text-[#063C30]">
            <th className="py-3 px-4 font-semibold">Applicant</th>
            <th className="py-3 px-4 font-semibold">Preferred Dept</th>
            <th className="py-3 px-4 font-semibold">Availability</th>
            <th className="py-3 px-4 font-semibold">Assign Dept</th>
            <th className="py-3 px-4 font-semibold">Status</th>
            <th className="py-3 px-4 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#063C30]/10">
          {vols.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-8 text-center text-[#172A26]/60">
                No volunteer applications submitted yet.
              </td>
            </tr>
          ) : (
            vols.map((v) => (
              <tr key={v.id}>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#063C30]">{v.fullName}</div>
                  <div className="text-[#172A26]/60">{v.email} · {v.phone}</div>
                </td>
                <td className="py-3 px-4">{deptName(v.departmentId)}</td>
                <td className="py-3 px-4">{v.availability}</td>
                <td className="py-3 px-4">
                  <select
                    value={v.assignedDepartmentId ?? v.departmentId ?? ''}
                    onChange={(e) =>
                      updateVolunteer(v.id, 'assigned', Number(e.target.value) || null)
                    }
                    className="px-2 py-1 bg-[#F7F4EA] border border-[#063C30]/15 rounded"
                  >
                    {depts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4 capitalize font-medium text-[#0B5944]">{v.status}</td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    onClick={() => updateVolunteer(v.id, 'approved')}
                    className="px-2.5 py-1 bg-[#063C30] text-[#F7F4EA] rounded cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => updateVolunteer(v.id, 'rejected')}
                    className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded cursor-pointer"
                  >
                    Decline
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function UsersRolesPanel({ apiFetch, notify }: { apiFetch: ApiProps['apiFetch']; notify: ApiProps['notify'] }) {
  const [usersList, setUsersList] = useState<Array<{
    id: number;
    email: string;
    displayName: string | null;
    roleSlug: string;
    isActive: boolean;
  }>>([]);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleSlug, setRoleSlug] = useState('website_admin');

  const load = async () => {
    const res = await apiFetch('/api/admin/users');
    if (res.ok) {
      const json = await res.json();
      setUsersList(json.users || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, displayName, roleSlug }),
    });
    if (res.ok) {
      notify('Administrator role assigned.');
      setEmail('');
      setDisplayName('');
      load();
    }
  };

  const updateUser = async (id: number, patch: { roleSlug?: string; isActive?: boolean }) => {
    const res = await apiFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      notify('User permissions updated.');
      load();
    }
  };

  const roleOptions = [
    { slug: 'super_admin', label: 'Super Administrator' },
    { slug: 'website_admin', label: 'Website Administrator' },
    { slug: 'registration_officer', label: 'Registration Officer' },
    { slug: 'programme_coordinator', label: 'Programme Coordinator' },
    { slug: 'media_officer', label: 'Media Officer' },
    { slug: 'volunteer_coordinator', label: 'Volunteer Coordinator' },
    { slug: 'member', label: 'Member (No Admin Access)' },
  ];

  return (
    <div className="space-y-6">
      <form onSubmit={handleAssign} className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#063C30]">
          <ShieldCheck className="w-4 h-4 text-[#C5A24F]" />
          <span>Grant or Pre-Assign Administrator Role</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="email"
            required
            placeholder="Google account email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <input
            type="text"
            required
            placeholder="Full name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
          <select
            value={roleSlug}
            onChange={(e) => setRoleSlug(e.target.value)}
            className="px-3 py-2 bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          >
            {roleOptions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg cursor-pointer"
        >
          Save Administrator Access
        </button>
      </form>

      <div className="bg-white border border-[#063C30]/12 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#063C30]/10 bg-[#F7F4EA] text-[#063C30]">
              <th className="py-3 px-4 font-semibold">User</th>
              <th className="py-3 px-4 font-semibold">Assigned Role</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#063C30]/10">
            {usersList.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#063C30]">{u.displayName || u.email}</div>
                  <div className="text-[#172A26]/60">{u.email}</div>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={u.roleSlug}
                    onChange={(e) => updateUser(u.id, { roleSlug: e.target.value })}
                    className="px-2.5 py-1.5 bg-[#F7F4EA] border border-[#063C30]/15 rounded"
                  >
                    {roleOptions.map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                    className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                      u.isActive ? 'bg-[#E7EEE8] text-[#063C30]' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Suspended'}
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
