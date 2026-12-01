import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Globe,
  HandHeart,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  QrCode,
  Radio,
  Settings,
  Shield,
  Users,
  UserCheck,
  Mic,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { BrandMark } from '../../components/BrandMark';
import {
  CheckInPanel,
  EditionsPanel,
  RegistrationsPanel,
  UsersRolesPanel,
  VolunteersPanel,
} from './AdminOperationsPanels';
import {
  LanguagesSettingsAdminPanel,
  MediaCommsAdminPanel,
  ProgrammeAdminPanel,
  SpeakersAdminPanel,
  VenueAdminPanel,
} from './AdminContentPanels';
import { EventEdition } from '../../types/platform';

interface OverviewResponse {
  edition: EventEdition;
  editions: EventEdition[];
  metrics: {
    registrations: {
      total: number;
      confirmed: number;
      pending: number;
      checkedIn: number;
      local: number;
      international: number;
      family: number;
    };
    volunteers: {
      total: number;
      pending: number;
      approved: number;
    };
    programmeSessions: number;
    announcements: number;
    mediaAssets: number;
    openEnquiries: number;
  };
  recentActivity: Array<{
    id: number;
    actorEmail: string;
    action: string;
    resourceType: string;
    createdAt: string;
  }>;
}

export function AdminDashboard() {
  const { firebaseUser, dbUser, role, loading, authError, signInWithGoogle, logout, getToken, hasPermission } =
    useAuth();
  const { data, navigate, refreshBootstrap } = usePlatform();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [selectedEditionId, setSelectedEditionId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getToken();
      return fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    },
    [getToken]
  );

  const loadOverview = useCallback(async () => {
    if (!dbUser || dbUser.roleSlug === 'member') return;
    const query = selectedEditionId ? `?editionId=${selectedEditionId}` : '';
    const res = await apiFetch(`/api/admin/overview${query}`);
    if (res.ok) {
      const json: OverviewResponse = await res.json();
      setOverview(json);
      if (!selectedEditionId && json.edition) {
        setSelectedEditionId(json.edition.id);
      }
    }
  }, [apiFetch, dbUser, selectedEditionId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-6">
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-8 text-center space-y-2">
          <p className="font-display text-xl text-[#063C30]">Verifying Administrator Session...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#063C30] flex items-center justify-center p-4 islamic-lattice-bg">
        <div className="bg-white border border-[#C5A24F]/40 rounded-2xl max-w-md w-full p-8 space-y-6 shadow-xl">
          <BrandMark label="Jalsa Uganda Admin" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#063C30]">
              Administration Portal
            </h1>
            <p className="text-sm text-[#172A26]/75 leading-relaxed">
              Sign in with an authorised Google account to manage registrations, programme
              timetables, volunteers, livestreams, and official event settings.
            </p>
          </div>
          {authError && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs px-3.5 py-2.5 rounded-lg">
              {authError}
            </div>
          )}
          <div className="space-y-3">
            <button
              onClick={signInWithGoogle}
              className="w-full py-3 px-4 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full py-2.5 px-4 bg-[#F7F4EA] text-[#063C30] text-xs font-medium rounded-lg hover:bg-[#E7EEE8] cursor-pointer"
            >
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!dbUser || dbUser.roleSlug === 'member') {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4">
        <div className="bg-white border border-[#063C30]/15 rounded-2xl max-w-md w-full p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#063C30]">
            Administrator Role Required
          </h1>
          <p className="text-sm text-[#172A26]/80 leading-relaxed">
            You are signed in as <strong>{firebaseUser.email}</strong>, which currently has
            standard member permissions. Ask a Super Administrator to assign your operational role in{' '}
            <em>Users & RBAC</em>.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Public Website
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 bg-[#E7EEE8] text-[#063C30] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard, perm: 'overview' },
    { id: 'editions', label: 'Editions & Event Dates', icon: Calendar, perm: 'editions' },
    { id: 'registrations', label: 'Registrations & Reports', icon: UserCheck, perm: 'registrations' },
    { id: 'checkin', label: 'QR Check-In Desk', icon: QrCode, perm: 'checkin' },
    { id: 'programme', label: 'Programme Sessions', icon: FileText, perm: 'programme' },
    { id: 'speakers', label: 'Speakers & Guests', icon: Mic, perm: 'speakers' },
    { id: 'volunteers', label: 'Volunteer Coordination', icon: HandHeart, perm: 'volunteers' },
    { id: 'venue', label: 'Venue & Directions', icon: MapPin, perm: 'venue' },
    { id: 'media', label: 'Live, Gallery & News', icon: Radio, perm: 'livestreams' },
    { id: 'languages', label: 'Multilingual Content', icon: Globe, perm: 'languages' },
    { id: 'enquiries', label: 'Contact Enquiries', icon: Mail, perm: 'enquiries' },
    { id: 'settings', label: 'Website & Contact CMS', icon: Settings, perm: 'settings' },
    { id: 'users', label: 'Users & RBAC Roles', icon: Users, perm: '*' },
    { id: 'audit', label: 'Security Audit Logs', icon: Shield, perm: '*' },
  ].filter((item) => hasPermission(item.perm));

  const currentEditionId = selectedEditionId || data?.edition.id || 1;
  const editionsList = overview?.editions || data?.editions || [];

  return (
    <div className="min-h-screen bg-[#F7F4EA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#063C30] text-[#F7F4EA] shrink-0 flex flex-col justify-between border-r border-[#C5A24F]/25">
        <div>
          <div className="px-5 py-5 border-b border-[#F7F4EA]/12">
            <BrandMark label="Jalsa Admin" inverted />
            <p className="text-[11px] text-[#C5A24F] mt-2 font-medium">
              {role?.name || dbUser.roleSlug}
            </p>
            <p className="text-[11px] text-[#F7F4EA]/65 truncate">{dbUser.email}</p>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C5A24F] text-[#063C30] font-semibold'
                      : 'text-[#F7F4EA]/80 hover:bg-[#0B5944]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#F7F4EA]/12 space-y-2">
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#F7F4EA]/85 hover:bg-[#0B5944] rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Site</span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-200 hover:bg-red-950/40 rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#063C30]/12 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#0B5944] font-medium">
              Jalsa Salana Uganda Administration /{' '}
              <span className="text-[#063C30] font-semibold">
                {navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {editionsList.length > 0 && (
              <select
                value={currentEditionId}
                onChange={(e) => setSelectedEditionId(Number(e.target.value))}
                aria-label="Select active edition"
                className="px-3 py-1.5 text-xs font-medium bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg text-[#063C30]"
              >
                {editionsList.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.title} ({ed.year})
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {toast && (
          <div className="mx-6 mt-4 bg-[#063C30] text-[#F7F4EA] text-xs px-4 py-2.5 rounded-lg border border-[#C5A24F]/40">
            {toast}
          </div>
        )}

        <main className="p-6 flex-1 space-y-6">
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Registrations', value: overview.metrics.registrations.total },
                  { label: 'Confirmed Participants', value: overview.metrics.registrations.confirmed },
                  { label: 'Pending Review', value: overview.metrics.registrations.pending },
                  { label: 'Volunteer Applications', value: overview.metrics.volunteers.total },
                  { label: 'Programme Sessions', value: overview.metrics.programmeSessions },
                  { label: 'Published Announcements', value: overview.metrics.announcements },
                  { label: 'Gallery Uploads', value: overview.metrics.mediaAssets },
                  { label: 'Open Enquiries', value: overview.metrics.openEnquiries },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white border border-[#063C30]/12 rounded-xl p-5"
                  >
                    <p className="text-xs text-[#0B5944] font-medium">{stat.label}</p>
                    <p className="font-mono tabular-nums text-3xl font-bold text-[#063C30] mt-2">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Participant Breakdown Visualization */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#063C30]">
                    Participant Breakdown
                  </h2>
                  {[
                    {
                      label: 'Local (Uganda)',
                      val: overview.metrics.registrations.local,
                      total: Math.max(1, overview.metrics.registrations.total),
                    },
                    {
                      label: 'International Delegates',
                      val: overview.metrics.registrations.international,
                      total: Math.max(1, overview.metrics.registrations.total),
                    },
                    {
                      label: 'Checked-In on Site',
                      val: overview.metrics.registrations.checkedIn,
                      total: Math.max(1, overview.metrics.registrations.total),
                    },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>{bar.label}</span>
                        <span className="font-mono tabular-nums font-semibold">{bar.val}</span>
                      </div>
                      <div className="h-2 bg-[#E7EEE8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#063C30]"
                          style={{ width: `${Math.round((bar.val / bar.total) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[#063C30]/12 rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-lg font-semibold text-[#063C30]">
                    Recent Administrative Activity
                  </h2>
                  {overview.recentActivity.length === 0 ? (
                    <p className="text-xs text-[#172A26]/65">No administrative actions logged yet.</p>
                  ) : (
                    <div className="divide-y divide-[#063C30]/10 text-xs">
                      {overview.recentActivity.slice(0, 6).map((act) => (
                        <div key={act.id} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-semibold text-[#063C30]">
                              {act.action}
                            </span>
                            <span className="text-[#172A26]/65 ml-2">{act.actorEmail}</span>
                          </div>
                          <span className="font-mono text-[11px] text-[#172A26]/55">
                            {new Date(act.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'editions' && (
            <EditionsPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              editions={editionsList}
              onRefreshBootstrap={async () => {
                await refreshBootstrap();
                await loadOverview();
              }}
              notify={notify}
            />
          )}

          {activeTab === 'registrations' && (
            <RegistrationsPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              editions={editionsList}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
            />
          )}

          {activeTab === 'checkin' && <CheckInPanel apiFetch={apiFetch} notify={notify} />}

          {activeTab === 'programme' && (
            <ProgrammeAdminPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
            />
          )}

          {activeTab === 'speakers' && (
            <SpeakersAdminPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
            />
          )}

          {activeTab === 'volunteers' && <VolunteersPanel apiFetch={apiFetch} notify={notify} />}

          {activeTab === 'venue' && (
            <VenueAdminPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
            />
          )}

          {activeTab === 'media' && (
            <MediaCommsAdminPanel
              apiFetch={apiFetch}
              editionId={currentEditionId}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
            />
          )}

          {activeTab === 'languages' && (
            <LanguagesSettingsAdminPanel
              apiFetch={apiFetch}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
              mode="languages"
            />
          )}

          {activeTab === 'enquiries' && (
            <LanguagesSettingsAdminPanel
              apiFetch={apiFetch}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
              mode="enquiries"
            />
          )}

          {activeTab === 'settings' && (
            <LanguagesSettingsAdminPanel
              apiFetch={apiFetch}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
              mode="settings"
            />
          )}

          {activeTab === 'users' && <UsersRolesPanel apiFetch={apiFetch} notify={notify} />}

          {activeTab === 'audit' && (
            <LanguagesSettingsAdminPanel
              apiFetch={apiFetch}
              onRefreshBootstrap={refreshBootstrap}
              notify={notify}
              mode="audit"
            />
          )}
        </main>
      </div>
    </div>
  );
}
