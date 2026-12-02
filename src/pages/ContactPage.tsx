import React, { useState } from 'react';
import { CheckCircle2, Globe, Mail, MapPin, Phone, Radio } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export function ContactPage() {
  const { data, editionSlug } = usePlatform();
  const contact = data?.settings?.contact_info;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          editionSlug,
          fullName,
          email,
          phone,
          subject,
          message,
          websiteUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not send enquiry.');
        return;
      }
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setErrorMsg('Network error while sending message.');
    } finally {
      setSubmitting(false);
    }
  };

  const socialLinks = [
    { label: 'YouTube (Hill TV)', url: contact?.socialLinks?.youtube },
    { label: 'Instagram (@JalsaUganda)', url: contact?.socialLinks?.instagram },
    { label: 'TikTok (@JalsaUganda)', url: contact?.socialLinks?.tiktok },
    { label: 'X (@JalsaUganda)', url: contact?.socialLinks?.x },
  ].filter((s) => Boolean(s.url));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          Organising Secretariat
        </p>
        <h1 className="font-display text-4xl font-bold text-[#063C30]">Contact Us</h1>
        <p className="text-base text-[#172A26]/75">
          Reach the Jalsa Salana Uganda Organising Committee regarding registrations, hospitality,
          international delegations, or media enquiries.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Official Info */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#063C30] text-[#F7F4EA] rounded-2xl p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-2xl font-semibold text-[#C5A24F]">
              Official Contact Information
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#F7F4EA]/60">Official Email</p>
                  <p className="font-medium">{contact?.email || 'info@jalsasalana.org'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#F7F4EA]/60">Telephone</p>
                  <p className="font-medium">{contact?.phone || '+256 776 131529'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Globe className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#F7F4EA]/60">Official Website</p>
                  <p className="font-medium">
                    {(contact?.website || 'jalsasalana.org').replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#F7F4EA]/60">Convention Venue</p>
                  <p className="font-medium">
                    {contact?.location || 'Rabwah Farm, Kyantamba, Kiboga District, Uganda'}
                  </p>
                </div>
              </div>
              {contact?.broadcastPartner && (
                <div className="flex items-start gap-3">
                  <Radio className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-[#F7F4EA]/60">Live Broadcast</p>
                    <p className="font-medium">{contact.broadcastPartner}</p>
                  </div>
                </div>
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <p className="text-xs text-[#F7F4EA]/60 mb-2.5">Official Social Channels</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {socialLinks.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#C5A24F] hover:underline font-medium"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white border border-[#063C30]/12 rounded-2xl p-6 sm:p-8">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#0B5944] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#063C30]">
                Enquiry Submitted
              </h2>
              <p className="text-sm text-[#172A26]/75 max-w-md mx-auto">
                Thank you for reaching out. Your message has been logged for review by the
                Secretariat.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-4 py-2 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#172A26] mb-1">
                    Full Name <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#172A26] mb-1">
                    Email Address <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-medium text-[#172A26] mb-1">
                    Telephone (Optional)
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium text-[#172A26] mb-1">
                    Subject <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-xs font-medium text-[#172A26] mb-1">
                  Message <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="contact-msg"
                  rows={5}
                  required
                  minLength={10}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4EA] border border-[#063C30]/15 rounded-lg"
                />
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
