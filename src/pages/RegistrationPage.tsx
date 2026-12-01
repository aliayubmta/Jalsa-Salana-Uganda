import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

interface FamilyMemberDraft {
  fullName: string;
  relationship: string;
  ageGroup: string;
  gender: string;
}

interface PassConfirmation {
  referenceCode: string;
  fullName: string;
  registrationType: string;
  participantScope: string;
  country: string;
  status: string;
  familyCount: number;
  qrToken: string;
  passUrl?: string;
  emailSent?: boolean;
  editionTitle?: string;
  venueSummary?: string;
}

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

export function RegistrationPage() {
  const { data, editionSlug } = usePlatform();
  const edition = data?.edition;
  const categories = data?.registrationCategories || [];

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
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberDraft[]>([]);
  const [accommodationRequired, setAccommodationRequired] = useState(false);
  const [accommodationPreference, setAccommodationPreference] = useState('');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [dietaryOrSpecialNotes, setDietaryOrSpecialNotes] = useState('');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passData, setPassData] = useState<PassConfirmation | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Check if URL has ?pass=<token>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const passToken = params.get('pass');
    if (passToken) {
      fetch(`/api/public/registrations/pass/${encodeURIComponent(passToken)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.pass) {
            setPassData(json.pass);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Generate QR image when passData is ready
  useEffect(() => {
    if (!passData?.qrToken) return;
    const payload = JSON.stringify({
      ref: passData.referenceCode,
      token: passData.qrToken,
    });
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#063C30', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [passData]);

  const mandatoryFields = edition?.mandatoryFields || ['fullName', 'email', 'phone', 'country'];
  const isRequired = (field: string) => mandatoryFields.includes(field);

  const handleAddFamilyMember = () => {
    setFamilyMembers((prev) => [
      ...prev,
      { fullName: '', relationship: 'Family Member', ageGroup: 'Adult', gender: '' },
    ]);
  };

  const handleRemoveFamilyMember = (idx: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/public/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          editionSlug,
          categoryId: categoryId ? Number(categoryId) : null,
          registrationType,
          participantScope,
          fullName,
          email,
          phone,
          country,
          cityRegion,
          gender,
          ageGroup,
          familyMembers: registrationType === 'family' ? familyMembers.filter((m) => m.fullName.trim()) : [],
          accommodationRequired,
          accommodationPreference,
          accessibilityNeeds,
          dietaryOrSpecialNotes,
          consentPrivacy,
          consentTerms,
          websiteUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not complete registration.');
        return;
      }
      setPassData({
        ...json.registration,
        qrToken: json.qrToken,
        passUrl: json.passUrl,
        emailSent: json.emailSent,
        editionTitle: edition?.title,
        venueSummary: edition?.venueSummary,
      });
    } catch {
      setErrorMsg('Network error while submitting registration.');
    } finally {
      setSubmitting(false);
    }
  };

  if (passData) {
    const logoUrl =
      data?.settings?.site_branding?.officialLogoUrl ||
      '/assets/aistudio/WhatsApp_Image_2026-11-30_at_23.17.54_13faca7a.jpeg';
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="bg-white border border-[#C5A24F]/50 rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#063C30]/10 pb-6">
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
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#063C30]">
                  {passData.editionTitle || edition?.title || '37th Jalsa Salana Uganda 2027'}
                </h1>
                <p className="text-xs sm:text-sm text-[#172A26]/75 mt-1">
                  {passData.venueSummary || edition?.venueSummary || 'Rabwah Farm, Kyantamba, Kiboga District'} · Present this QR pass at check-in.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="no-print px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944] cursor-pointer shrink-0"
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
                  {passData.referenceCode}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#172A26]/60">Participant Name</p>
                  <p className="font-semibold text-[#063C30]">{passData.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Status</p>
                  <p className="font-semibold text-[#0B5944] capitalize">{passData.status}</p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Registration Type</p>
                  <p className="capitalize">
                    {passData.registrationType}
                    {passData.familyCount > 0 ? ` (+${passData.familyCount} family)` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#172A26]/60">Country & Scope</p>
                  <p className="capitalize">
                    {passData.country} · {passData.participantScope}
                  </p>
                </div>
              </div>
              {passData.emailSent && (
                <p className="text-xs text-[#0B5944] bg-[#E7EEE8] px-3 py-2 rounded-lg">
                  A confirmation email with your registration reference has been sent.
                </p>
              )}
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#F7F4EA] border border-[#063C30]/12 rounded-2xl p-6">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Registration QR Code" className="w-48 h-48 rounded-lg" />
              ) : (
                <QrCode className="w-32 h-32 text-[#063C30]" />
              )}
              <span className="font-mono text-[11px] text-[#172A26]/65 mt-2">
                {passData.referenceCode}
              </span>
            </div>
          </div>

          <div className="no-print pt-4 border-t border-[#063C30]/10 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setPassData(null)}
              className="text-sm font-medium text-[#0B5944] hover:underline cursor-pointer"
            >
              Register Another Participant
            </button>
            {passData.passUrl && (
              <span className="text-xs text-[#172A26]/65">
                Bookmark your pass URL to access this QR code anytime.
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          Online Delegate Registration
        </p>
        <h1 className="font-display text-4xl font-bold text-[#063C30]">
          Register for {edition?.title || 'Jalsa Salana Uganda 2027'}
        </h1>
        <p className="text-base text-[#172A26]/75 leading-relaxed">
          No online payment is required. Complete your participant details below to receive a unique
          registration reference and digital QR pass.
        </p>
      </header>

      {edition && !edition.registrationOpen ? (
        <div className="bg-white border border-[#063C30]/15 rounded-2xl p-8 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#063C30]">
            Registration Currently Closed
          </h2>
          <p className="text-sm text-[#172A26]/75 mt-2">
            Please check official announcements or contact the Organising Committee for assistance.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 space-y-8 shadow-xs"
        >
          {/* Honeypot */}
          <input
            type="text"
            name="websiteUrl"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {/* Step 1: Registration Type & Scope */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B5944] mb-2">
                Registration Type
              </label>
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
                  disabled={edition?.allowFamilyRegistration === false}
                  onClick={() => setRegistrationType('family')}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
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
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B5944] mb-2">
                Participant Scope
              </label>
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
                  Full Name {isRequired('fullName') && <span className="text-red-700">*</span>}
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required={isRequired('fullName')}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#172A26] mb-1">
                  Email Address {isRequired('email') && <span className="text-red-700">*</span>}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required={isRequired('email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-[#172A26] mb-1">
                  Telephone / WhatsApp {isRequired('phone') && <span className="text-red-700">*</span>}
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required={isRequired('phone')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+256..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg focus:outline-none focus:border-[#0B5944]"
                />
              </div>

              <div>
                <label htmlFor="reg-country" className="block text-xs font-medium text-[#172A26] mb-1">
                  Country {isRequired('country') && <span className="text-red-700">*</span>}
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
                  City / Jamaat / Region {isRequired('cityRegion') && <span className="text-red-700">*</span>}
                </label>
                <input
                  id="reg-city"
                  type="text"
                  required={isRequired('cityRegion')}
                  value={cityRegion}
                  onChange={(e) => setCityRegion(e.target.value)}
                  placeholder="e.g., Kampala, Jinja, Mbale, London"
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
                  Gender (For Separate Seating & Accommodation)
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
                  Accompanying Family Members
                </h2>
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="px-3 py-1.5 bg-[#E7EEE8] text-[#063C30] text-xs font-semibold rounded-lg inline-flex items-center gap-1 hover:bg-[#d8e3da] cursor-pointer"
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

          {errorMsg && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-lg"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting Registration...' : 'Complete Registration & Generate Pass'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
