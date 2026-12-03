import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  LogOut,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { PRIMARY_ORGANIZER_EMAIL, useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import {
  buildRegistrationsCsv,
  deleteRegistrationRecord,
  FIELD_LIMITS,
  RegistrationFamilyMember,
  RegistrationRecord,
  submitRegistrationToFirestore,
  subscribeToRegistrations,
  updateRegistrationStatus,
} from '../lib/registrations';

const LOCAL_RECEIPTS_KEY = 'jalsa_local_passes';

const COUNTRIES = [
  'Uganda',
  'Kenya',
  'Tanzania',
  'Rwanda',
  'Burundi',
  'South Sudan',
  'DR Congo',
  'United Kingdom',
  'Canada',
  'United States',
  'Germany',
  'India',
  'Pakistan',
  'Nigeria',
  'Ghana',
  'South Africa',
  'United Arab Emirates',
  'Other',
];

function loadSavedPasses(): RegistrationRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RegistrationRecord[]) : [];
  } catch {
    return [];
  }
}

interface ConfirmModalState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

export function RegistrationPage() {
  const { data } = usePlatform();
  const { user, authReady, isOrganizer, isLoggingIn, authError, signInWithGoogle, logout } =
    useAuth();

  const edition = data.edition;
  const categories = data.registrationCategories;

  // Delegate registration form state
  const [registrationType, setRegistrationType] = useState<'individual' | 'family'>('individual');
  const [participantScope, setParticipantScope] = useState<'local' | 'international'>('local');
  const [categoryId, setCategoryId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Uganda');
  const [cityRegion, setCityRegion] = useState('');
  const [gender, setGender] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [familyMembers, setFamilyMembers] = useState<RegistrationFamilyMember[]>([]);
  const [accommodationRequired, setAccommodationRequired] = useState(false);
  const [accommodationPreference, setAccommodationPreference] = useState('');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [dietaryOrSpecialNotes, setDietaryOrSpecialNotes] = useState('');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activePass, setActivePass] = useState<RegistrationRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [savedPasses, setSavedPasses] = useState<RegistrationRecord[]>(() => loadSavedPasses());

  // Organizer Firestore directory state
  const [dbRecords, setDbRecords] = useState<RegistrationRecord[]>([]);
  const [dbError, setDbError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'local' | 'international'>('all');
  const [busyRecordId, setBusyRecordId] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);

  // Generate QR Pass image when activePass updates
  useEffect(() => {
    if (!activePass?.qrToken) return;
    const payload = JSON.stringify({
      event: '37th Jalsa Salana Uganda 2027',
      ref: activePass.referenceCode,
      name: activePass.fullName,
      token: activePass.qrToken,
    });
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#063C30', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [activePass]);

  // Attach live Firestore subscription ONLY when authReady && isOrganizer
  useEffect(() => {
    if (!authReady || !isOrganizer) {
      setDbRecords([]);
      return;
    }
    setDbError(null);
    const unsub = subscribeToRegistrations(
      (records) => setDbRecords(records),
      (err) => {
        setDbError(err.message);
      }
    );
    return () => unsub();
  }, [authReady, isOrganizer]);

  const handleAddFamilyMember = () => {
    if (familyMembers.length >= FIELD_LIMITS.maxFamilyMembers) return;
    setFamilyMembers((prev) => [
      ...prev,
      { fullName: '', relationship: 'Family Member', ageGroup: 'Adult' },
    ]);
  };

  const handleRemoveFamilyMember = (idx: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const catName =
        categories.find((c) => String(c.id) === categoryId)?.name || 'General Delegate';

      const createdRecord = await submitRegistrationToFirestore({
        fullName,
        email,
        phone,
        country,
        cityRegion,
        categoryName: catName,
        participantScope,
        registrationType,
        gender,
        ageGroup,
        familyMembers,
        accommodationRequired,
        accommodationPreference,
        accessibilityNeeds,
        dietaryOrSpecialNotes,
      });

      const nextPasses = [createdRecord, ...savedPasses].slice(0, 10);
      setSavedPasses(nextPasses);
      try {
        window.localStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify(nextPasses));
      } catch {
        // Non-fatal
      }

      setActivePass(createdRecord);
    } catch (err: unknown) {
      let friendly = 'Could not save registration. Please verify your entries and try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          friendly = parsed?.error || err.message;
        } catch {
          friendly = err.message;
        }
      }
      setFormError(friendly);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCheckIn = async (record: RegistrationRecord) => {
    setBusyRecordId(record.id);
    setDbError(null);
    try {
      const nextStatus = record.status === 'checked_in' ? 'confirmed' : 'checked_in';
      await updateRegistrationStatus(record.id, nextStatus);
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : 'Unable to update registration status.');
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleRequestDelete = (record: RegistrationRecord) => {
    setConfirmModal({
      title: `Remove Registration ${record.referenceCode}?`,
      description: `This will permanently delete the registration record for ${record.fullName} (${record.country}) from the database.`,
      confirmLabel: 'Delete Record',
      onConfirm: async () => {
        setBusyRecordId(record.id);
        setDbError(null);
        try {
          await deleteRegistrationRecord(record.id);
        } catch (err: unknown) {
          setDbError(err instanceof Error ? err.message : 'Unable to delete registration.');
        } finally {
          setBusyRecordId(null);
        }
      },
    });
  };

  const handleExportCsv = () => {
    const csv = buildRegistrationsCsv(dbRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalsa-salana-uganda-2027-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredDbRecords = dbRecords.filter((rec) => {
    if (scopeFilter !== 'all' && rec.participantScope !== scopeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        rec.fullName.toLowerCase().includes(q) ||
        rec.referenceCode.toLowerCase().includes(q) ||
        rec.country.toLowerCase().includes(q) ||
        rec.cityRegion.toLowerCase().includes(q) ||
        rec.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const logoUrl =
    data.settings.site_branding?.officialLogoUrl ||
    '/assets/aistudio/WhatsApp_Image_2026-11-30_at_23.17.54_13faca7a.jpeg';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 lg:py-14 space-y-10">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          Online Delegate Registration
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#063C30]">
          Register for {edition.title}
        </h1>
        <p className="text-sm sm:text-base text-[#172A26]/75 leading-relaxed max-w-3xl">
          Complete your participant details below to receive an instant reference code and digital QR
          check-in pass. Registrations sync directly with the Official Registration Form managed by{' '}
          <strong className="text-[#063C30]">Jalsa Salana Digital Team</strong>.
        </p>
      </header>

      {/* Active Digital Pass View OR Registration Form */}
      {activePass ? (
        <div className="bg-white border border-[#C5A24F]/50 rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#063C30]/10 pb-6">
            <div className="flex items-start gap-4">
              <img
                src={logoUrl}
                alt="Jalsa Salana Uganda Official Logo"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#C5A24F]/50 bg-white shrink-0"
              />
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B5944] uppercase tracking-wider mb-1">
                  <CheckCircle2 className="w-4 h-4 text-[#0B5944]" />
                  <span>Official Digital Registration Pass</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#063C30]">
                  {edition.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#172A26]/75 mt-1">
                  {edition.venueSummary} · Present this QR pass at check-in.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944] cursor-pointer shrink-0 self-start"
            >
              <Printer className="w-4 h-4" />
              <span>Print Pass</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <div>
                <p className="text-xs text-[#172A26]/60 uppercase tracking-wider">Reference Code</p>
                <p className="font-mono text-2xl font-bold text-[#063C30] tabular-nums">
                  {activePass.referenceCode}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#172A26]/60">Participant Name</p>
                  <p className="font-semibold text-[#063C30]">{activePass.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Database Status</p>
                  <p className="font-semibold text-[#0B5944] capitalize">
                    Saved · {activePass.status.replace('_', ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Registration Type</p>
                  <p className="capitalize">
                    {activePass.registrationType}
                    {activePass.familyMembers.length > 0
                      ? ` (+${activePass.familyMembers.length} family)`
                      : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Country & Scope</p>
                  <p className="capitalize">
                    {activePass.country} · {activePass.participantScope}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#063C30] bg-[#E7EEE8] px-3.5 py-2.5 rounded-lg leading-relaxed">
                Your registration has been saved directly to the hosted Jalsa Salana database.
                Bookmark or print this digital QR pass for quick check-in at Rabwah Farm, Kyantamba.
              </p>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#F7F4EA] border border-[#063C30]/12 rounded-2xl p-6">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Registration QR Code" className="w-48 h-48 rounded-lg" />
              ) : (
                <QrCode className="w-32 h-32 text-[#063C30]" />
              )}
              <span className="font-mono text-[11px] text-[#172A26]/65 mt-2">
                {activePass.referenceCode}
              </span>
            </div>
          </div>

          <div className="no-print pt-4 border-t border-[#063C30]/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActivePass(null);
                setFullName('');
                setEmail('');
                setPhone('');
                setCityRegion('');
                setFamilyMembers([]);
                setAccommodationPreference('');
                setAccessibilityNeeds('');
                setDietaryOrSpecialNotes('');
              }}
              className="text-sm font-medium text-[#0B5944] hover:underline cursor-pointer"
            >
              Register Another Participant
            </button>
            <span className="text-xs text-[#172A26]/65">
              Queries: info@jalsasalana.org · +256 776 131529
            </span>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitRegistration}
          className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 space-y-8 shadow-xs"
        >
          {/* Step 1: Registration Type & Scope */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#0B5944] mb-2">
                Registration Type
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F4EA] rounded-xl border border-[#063C30]/12">
                <button
                  type="button"
                  onClick={() => setRegistrationType('individual')}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    registrationType === 'individual'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#172A26] hover:bg-white/60'
                  }`}
                >
                  Individual
                </button>
                <button
                  type="button"
                  onClick={() => setRegistrationType('family')}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    registrationType === 'family'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#172A26] hover:bg-white/60'
                  }`}
                >
                  Family
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#0B5944] mb-2">
                Participant Scope
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7F4EA] rounded-xl border border-[#063C30]/12">
                <button
                  type="button"
                  onClick={() => {
                    setParticipantScope('local');
                    setCountry('Uganda');
                  }}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    participantScope === 'local'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#172A26] hover:bg-white/60'
                  }`}
                >
                  Local (Uganda)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setParticipantScope('international');
                    if (country === 'Uganda') setCountry('Kenya');
                  }}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    participantScope === 'international'
                      ? 'bg-[#063C30] text-[#F7F4EA]'
                      : 'text-[#172A26] hover:bg-white/60'
                  }`}
                >
                  International
                </button>
              </div>
            </div>
          </div>

          {/* Primary Participant Details */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#063C30] border-b border-[#063C30]/10 pb-2">
              Primary Participant Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-medium text-[#172A26] mb-1">
                  Full Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.fullNameMin}
                  maxLength={FIELD_LIMITS.fullNameMax}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#172A26] mb-1">
                  Email Address <span className="text-red-700">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  minLength={FIELD_LIMITS.emailMin}
                  maxLength={FIELD_LIMITS.emailMax}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-[#172A26] mb-1">
                  Telephone / WhatsApp <span className="text-red-700">*</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  minLength={FIELD_LIMITS.phoneMin}
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+256..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-country" className="block text-xs font-medium text-[#172A26] mb-1">
                  Country <span className="text-red-700">*</span>
                </label>
                <select
                  id="reg-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-city" className="block text-xs font-medium text-[#172A26] mb-1">
                  City / Jamaat / Region
                </label>
                <input
                  id="reg-city"
                  type="text"
                  maxLength={FIELD_LIMITS.cityRegionMax}
                  value={cityRegion}
                  onChange={(e) => setCityRegion(e.target.value)}
                  placeholder="e.g., Kampala, Jinja, Mbale, Kiboga"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-category" className="block text-xs font-medium text-[#172A26] mb-1">
                  Participant Category
                </label>
                <select
                  id="reg-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                >
                  <option value="">Select category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-gender" className="block text-xs font-medium text-[#172A26] mb-1">
                  Gender (For Seating & Hospitality)
                </label>
                <select
                  id="reg-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                >
                  <option value="">Prefer to specify later</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-age" className="block text-xs font-medium text-[#172A26] mb-1">
                  Age Group
                </label>
                <select
                  id="reg-age"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                >
                  <option value="">Select age group...</option>
                  <option value="Under 15">Under 15</option>
                  <option value="15–25">15–25</option>
                  <option value="26–40">26–40</option>
                  <option value="41–60">41–60</option>
                  <option value="Over 60">Over 60</option>
                </select>
              </div>
            </div>
          </div>

          {/* Family Members Section */}
          {registrationType === 'family' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#063C30]/10 pb-2">
                <h2 className="font-display text-xl font-semibold text-[#063C30]">
                  Accompanying Family Members ({familyMembers.length}/{FIELD_LIMITS.maxFamilyMembers})
                </h2>
                <button
                  type="button"
                  disabled={familyMembers.length >= FIELD_LIMITS.maxFamilyMembers}
                  onClick={handleAddFamilyMember}
                  className="px-3 py-1.5 bg-[#E7EEE8] text-[#063C30] text-xs font-semibold rounded-lg inline-flex items-center gap-1 hover:bg-[#d8e3da] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Member</span>
                </button>
              </div>

              {familyMembers.length === 0 ? (
                <p className="text-sm text-[#172A26]/70">
                  Click &ldquo;Add Member&rdquo; to include spouse, children, or relatives attending
                  with you.
                </p>
              ) : (
                <div className="space-y-3">
                  {familyMembers.map((member, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#F7F4EA] p-4 rounded-xl border border-[#063C30]/10"
                    >
                      <input
                        type="text"
                        placeholder="Full name"
                        maxLength={120}
                        value={member.fullName}
                        onChange={(e) => {
                          const next = [...familyMembers];
                          next[idx].fullName = e.target.value;
                          setFamilyMembers(next);
                        }}
                        className="px-3 py-2 text-sm bg-white border border-[#063C30]/15 rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Relationship"
                        maxLength={60}
                        value={member.relationship}
                        onChange={(e) => {
                          const next = [...familyMembers];
                          next[idx].relationship = e.target.value;
                          setFamilyMembers(next);
                        }}
                        className="px-3 py-2 text-sm bg-white border border-[#063C30]/15 rounded-lg"
                      />
                      <select
                        value={member.ageGroup}
                        onChange={(e) => {
                          const next = [...familyMembers];
                          next[idx].ageGroup = e.target.value;
                          setFamilyMembers(next);
                        }}
                        className="px-3 py-2 text-sm bg-white border border-[#063C30]/15 rounded-lg"
                      >
                        <option value="Child">Child</option>
                        <option value="Youth">Youth</option>
                        <option value="Adult">Adult</option>
                        <option value="Senior">Senior</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveFamilyMember(idx)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Accommodation & Accessibility */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#063C30] border-b border-[#063C30]/10 pb-2">
              Accommodation & Special Assistance
            </h2>

            <label className="flex items-center gap-3 text-sm text-[#172A26] cursor-pointer">
              <input
                type="checkbox"
                checked={accommodationRequired}
                onChange={(e) => setAccommodationRequired(e.target.checked)}
                className="w-4 h-4 accent-[#063C30]"
              />
              <span>I / our group require official Jalsa accommodation guidance or lodging.</span>
            </label>

            {accommodationRequired && (
              <div>
                <label htmlFor="reg-acc-pref" className="block text-xs font-medium text-[#172A26] mb-1">
                  Accommodation Preference / Notes
                </label>
                <input
                  id="reg-acc-pref"
                  type="text"
                  maxLength={FIELD_LIMITS.accommodationPreferenceMax}
                  value={accommodationPreference}
                  onChange={(e) => setAccommodationPreference(e.target.value)}
                  placeholder="e.g., Family lodging, Jamaat guest hall, hotel recommendation"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-access" className="block text-xs font-medium text-[#172A26] mb-1">
                  Accessibility or Medical Assistance Needs
                </label>
                <textarea
                  id="reg-access"
                  rows={2}
                  maxLength={FIELD_LIMITS.accessibilityNeedsMax}
                  value={accessibilityNeeds}
                  onChange={(e) => setAccessibilityNeeds(e.target.value)}
                  placeholder="Wheelchair access, mobility support, elderly assistance..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="reg-notes" className="block text-xs font-medium text-[#172A26] mb-1">
                  Dietary or Additional Notes
                </label>
                <textarea
                  id="reg-notes"
                  rows={2}
                  maxLength={FIELD_LIMITS.dietaryOrSpecialNotesMax}
                  value={dietaryOrSpecialNotes}
                  onChange={(e) => setDietaryOrSpecialNotes(e.target.value)}
                  placeholder="Optional notes for hospitality coordination..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Consent */}
          <div className="space-y-3 pt-2 border-t border-[#063C30]/10">
            <label className="flex items-start gap-3 text-xs sm:text-sm text-[#172A26]/85 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentPrivacy}
                onChange={(e) => setConsentPrivacy(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#063C30]"
              />
              <span>
                I consent to the Jalsa Salana Uganda Organising Committee processing my registration
                details for event coordination, hospitality, and security verification.
              </span>
            </label>
            <label className="flex items-start gap-3 text-xs sm:text-sm text-[#172A26]/85 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentTerms}
                onChange={(e) => setConsentTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#063C30]"
              />
              <span>
                I agree to abide by the official attendance guidelines and etiquettes of Jalsa Salana
                Uganda.
              </span>
            </label>
          </div>

          {formError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-lg"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#172A26]/65">
              Instant QR pass generated and stored directly in the hosted database.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving Registration...' : 'Complete Registration & Generate Pass'}
            </button>
          </div>
        </form>
      )}

      {/* Recent Device Passes (Quick Re-open) */}
      {!activePass && savedPasses.length > 0 && (
        <div className="no-print bg-[#E7EEE8]/70 border border-[#063C30]/12 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B5944]">
              Recent Passes on This Device
            </p>
            <p className="text-xs text-[#172A26]/75 mt-0.5">
              Select a recently submitted pass to reprint or view its QR code.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedPasses.slice(0, 3).map((pass) => (
              <button
                key={pass.id}
                type="button"
                onClick={() => setActivePass(pass)}
                className="px-3 py-1.5 bg-white border border-[#063C30]/15 rounded-lg text-xs font-medium text-[#063C30] hover:border-[#C5A24F] cursor-pointer"
              >
                {pass.referenceCode} · {pass.fullName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hosted Registration Database Directory (Organizer Only) */}
      <section className="no-print bg-white border border-[#063C30]/15 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#063C30]/10 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
              <Database className="w-4 h-4 text-[#C5A24F]" />
              <span>Hosted Registration Database · Jalsa Salana Digital Team</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#063C30]">
              Registered Delegates Directory
            </h2>
            <p className="text-xs sm:text-sm text-[#172A26]/75">
              All delegate registrations are persisted in Firestore with strict privacy protection.
              Authorized organizers can sign in to view records, manage check-ins, and export CSVs.
            </p>
          </div>

          {isOrganizer && dbRecords.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 bg-[#E7EEE8] hover:bg-[#d8e3da] text-[#063C30] text-xs font-semibold rounded-lg inline-flex items-center gap-2 shrink-0 self-start md:self-auto cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV ({dbRecords.length})</span>
            </button>
          )}
        </div>

        {(authError || dbError) && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm px-4 py-3 rounded-lg flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError || dbError}</span>
          </div>
        )}

        {!authReady ? (
          <p className="text-xs text-[#172A26]/65">Checking organizer session...</p>
        ) : !user ? (
          <div className="bg-[#F7F4EA] border border-[#063C30]/12 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-sm font-semibold text-[#063C30]">
                Organizer Sign-In Required to View Attendee Records
              </p>
              <p className="text-xs text-[#172A26]/75 leading-relaxed">
                Public visitors can submit registrations freely above. To view submitted attendee
                records, check in arrivals, or export CSV rosters, sign in with your authorized
                Google account ({PRIMARY_ORGANIZER_EMAIL}).
              </p>
            </div>
            <div className="shrink-0">
              <GoogleSignInButton
                onClick={signInWithGoogle}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
              />
            </div>
          </div>
        ) : !isOrganizer ? (
          <div className="bg-[#F7F4EA] border border-[#063C30]/12 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm">
            <div>
              <p className="font-semibold text-[#063C30]">Signed in as {user.email}</p>
              <p className="text-[#172A26]/75 mt-0.5">
                Delegate records are private to authorized Jalsa Salana Digital Team organizers.
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#063C30]/15 rounded-lg text-xs font-semibold text-[#063C30] hover:bg-[#E7EEE8] shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Authenticated Organizer Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F4EA] border border-[#063C30]/12 rounded-xl px-4 py-3 text-xs sm:text-sm">
              <div>
                <span className="text-[#172A26]/65">Verified Organizer: </span>
                <strong className="text-[#063C30]">{user.email}</strong>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5944] hover:text-[#063C30] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Live Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total Registered', value: dbRecords.length },
                {
                  label: 'Local (Uganda)',
                  value: dbRecords.filter((r) => r.participantScope === 'local').length,
                },
                {
                  label: 'International',
                  value: dbRecords.filter((r) => r.participantScope === 'international').length,
                },
                {
                  label: 'Checked In',
                  value: dbRecords.filter((r) => r.status === 'checked_in').length,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#F7F4EA] border border-[#063C30]/10 rounded-xl p-4"
                >
                  <p className="text-[11px] uppercase tracking-wider text-[#0B5944] font-semibold">
                    {stat.label}
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#063C30] mt-1 tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Search & Scope Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-[#0B5944] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, reference code, country, or phone..."
                  className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                />
              </div>
              <select
                value={scopeFilter}
                onChange={(e) =>
                  setScopeFilter(e.target.value as 'all' | 'local' | 'international')
                }
                aria-label="Filter registrations by scope"
                className="px-3.5 py-2 text-xs sm:text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
              >
                <option value="all">All Scopes</option>
                <option value="local">Local (Uganda)</option>
                <option value="international">International</option>
              </select>
            </div>

            {/* Live Table */}
            <div className="border border-[#063C30]/12 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#063C30]/5 text-[#063C30]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Ref Code</th>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Delegate</th>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Location</th>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Type</th>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Status</th>
                      <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#063C30]/10">
                    {filteredDbRecords.map((rec) => {
                      const busy = busyRecordId === rec.id;
                      return (
                        <tr key={rec.id} className="hover:bg-[#F7F4EA]/50">
                          <td className="px-3.5 py-3 font-mono font-semibold text-[#063C30] whitespace-nowrap">
                            {rec.referenceCode}
                          </td>
                          <td className="px-3.5 py-3">
                            <p className="font-semibold text-[#063C30]">{rec.fullName}</p>
                            <p className="text-[11px] text-[#172A26]/70">
                              {rec.phone} · {rec.email}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            {rec.cityRegion ? `${rec.cityRegion}, ` : ''}
                            {rec.country}
                          </td>
                          <td className="px-3.5 py-3 capitalize whitespace-nowrap">
                            {rec.registrationType}
                            {rec.familyMembers.length > 0
                              ? ` (+${rec.familyMembers.length})`
                              : ''}
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap capitalize font-medium text-[#0B5944]">
                            {rec.status.replace('_', ' ')}
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleCheckIn(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E7EEE8] hover:bg-[#d8e3da] text-[#063C30] rounded-md font-medium disabled:opacity-50 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{rec.status === 'checked_in' ? 'Checked In' : 'Check In'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRequestDelete(rec)}
                              aria-label={`Delete ${rec.fullName}`}
                              className="inline-flex items-center p-1.5 text-red-700 hover:bg-red-50 rounded-md disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredDbRecords.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#172A26]/65">
                          {dbRecords.length === 0
                            ? 'No registrations recorded yet. Submit the form above to test live database saving.'
                            : 'No registrations matched your current search or scope filter.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Confirmation Modal for Delete */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#063C30]/15">
            <h3 className="font-display text-xl font-semibold text-[#063C30]">
              {confirmModal.title}
            </h3>
            <p className="text-sm text-[#172A26]/80 leading-relaxed">
              {confirmModal.description}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-xs font-medium bg-[#F7F4EA] text-[#172A26] border border-[#063C30]/15 rounded-lg hover:bg-[#E7EEE8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await action();
                }}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg hover:bg-red-800 cursor-pointer"
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
