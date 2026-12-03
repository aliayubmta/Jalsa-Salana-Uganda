import React, { useState } from 'react';
import { CheckCircle2, HandHeart, Mail } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export function VolunteerPage() {
  const { data } = usePlatform();
  const departments = data.volunteerDepartments;

  const [departmentId, setDepartmentId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Uganda');
  const [cityRegion, setCityRegion] = useState('');
  const [availability, setAvailability] = useState('All Three Days');
  const [experience, setExperience] = useState('');
  const [skills, setSkills] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const selectedDept = departments.find((d) => String(d.id) === departmentId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = `VOL-2027-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setReferenceCode(code);
    setSubmitted(true);
  };

  if (submitted) {
    const mailBody = [
      `Volunteer Reference: ${referenceCode}`,
      `Name: ${fullName}`,
      `Department: ${selectedDept?.name || 'General Service'}`,
      `Availability: ${availability}`,
      `Phone / WhatsApp: ${phone}`,
      `Email: ${email}`,
      `Location: ${cityRegion ? `${cityRegion}, ` : ''}${country}`,
      skills ? `Skills: ${skills}` : '',
      experience ? `Experience: ${experience}` : '',
      additionalInfo ? `Notes: ${additionalInfo}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const mailtoHref = `mailto:info@jalsasalana.org?subject=${encodeURIComponent(
      `Volunteer Application (${selectedDept?.name || 'Jalsa 2027'}) - ${fullName}`
    )}&body=${encodeURIComponent(mailBody)}`;

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#C5A24F]/40 rounded-2xl p-8 text-center space-y-5">
          <CheckCircle2 className="w-10 h-10 text-[#0B5944] mx-auto" />
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#0B5944] uppercase tracking-wider">
              Ref: {referenceCode}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#063C30]">
              Volunteer Application Prepared
            </h1>
            <p className="text-sm sm:text-base text-[#172A26]/80 leading-relaxed">
              Jazakumullahu Ahsanal Jaza, {fullName}. Please send your prepared details to the
              Volunteer Desk via email or WhatsApp at <strong className="text-[#063C30]">+256 776 131529</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={mailtoHref}
              className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944]"
            >
              <Mail className="w-4 h-4" />
              <span>Email Application to info@jalsasalana.org</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setFullName('');
                setEmail('');
                setPhone('');
              }}
              className="px-5 py-2.5 bg-[#F7F4EA] border border-[#063C30]/15 text-[#063C30] text-xs font-semibold rounded-lg hover:bg-[#E7EEE8] cursor-pointer"
            >
              Submit Another Application
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="max-w-3xl space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          <HandHeart className="w-4 h-4 text-[#C5A24F]" />
          <span>Khidmat-e-Khalq & Guest Service</span>
        </div>
        <h1 className="font-display text-4xl font-bold text-[#063C30]">
          Volunteer Registration
        </h1>
        <p className="text-base text-[#172A26]/75 leading-relaxed">
          Join the dedicated service teams caring for the guests of {data.edition.title}.
        </p>
      </header>

      {/* Department Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {departments.map((dept) => {
          const active = departmentId === String(dept.id);
          return (
            <button
              key={dept.id}
              type="button"
              onClick={() => setDepartmentId(String(dept.id))}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#063C30] text-[#F7F4EA] border-[#C5A24F]'
                  : 'bg-white text-[#172A26] border-[#063C30]/12 hover:border-[#0B5944]'
              }`}
            >
              <p className={`font-display text-base font-semibold ${active ? 'text-[#C5A24F]' : 'text-[#063C30]'}`}>
                {dept.name}
              </p>
              {dept.description && (
                <p className={`text-xs mt-1 leading-relaxed ${active ? 'text-[#F7F4EA]/80' : 'text-[#172A26]/70'}`}>
                  {dept.description}
                </p>
              )}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="vol-dept" className="block text-xs font-medium text-[#172A26] mb-1">
              Preferred Department <span className="text-red-700">*</span>
            </label>
            <select
              id="vol-dept"
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            >
              <option value="">Select department...</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="vol-avail" className="block text-xs font-medium text-[#172A26] mb-1">
              Availability <span className="text-red-700">*</span>
            </label>
            <select
              id="vol-avail"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            >
              <option value="All Three Days">All Three Days</option>
              <option value="Pre-Jalsa Setup & All Days">Pre-Jalsa Setup & All Days</option>
              <option value="Day 1 Only">Day 1 Only</option>
              <option value="Day 2 Only">Day 2 Only</option>
              <option value="Day 3 & Wind-up">Day 3 & Wind-up</option>
            </select>
          </div>

          <div>
            <label htmlFor="vol-name" className="block text-xs font-medium text-[#172A26] mb-1">
              Full Name <span className="text-red-700">*</span>
            </label>
            <input
              id="vol-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="vol-email" className="block text-xs font-medium text-[#172A26] mb-1">
              Email Address <span className="text-red-700">*</span>
            </label>
            <input
              id="vol-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="vol-phone" className="block text-xs font-medium text-[#172A26] mb-1">
              Telephone / WhatsApp <span className="text-red-700">*</span>
            </label>
            <input
              id="vol-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="vol-country" className="block text-xs font-medium text-[#172A26] mb-1">
              Country & City/Jamaat <span className="text-red-700">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="vol-country"
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
                className="w-full px-3 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
              />
              <input
                type="text"
                value={cityRegion}
                onChange={(e) => setCityRegion(e.target.value)}
                placeholder="City / Jamaat"
                className="w-full px-3 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="vol-skills" className="block text-xs font-medium text-[#172A26] mb-1">
              Relevant Skills / Certifications
            </label>
            <textarea
              id="vol-skills"
              rows={2}
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="First aid, audio/video, languages spoken, driving license..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="vol-exp" className="block text-xs font-medium text-[#172A26] mb-1">
              Prior Jalsa / Event Service Experience
            </label>
            <textarea
              id="vol-exp"
              rows={2}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Briefly describe previous duties if any..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label htmlFor="vol-extra" className="block text-xs font-medium text-[#172A26] mb-1">
            Additional Information
          </label>
          <textarea
            id="vol-extra"
            rows={2}
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg cursor-pointer"
          >
            Submit Volunteer Application
          </button>
        </div>
      </form>
    </div>
  );
}
