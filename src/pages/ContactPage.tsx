import React, { useState } from 'react';
import { CheckCircle2, Globe, Mail, MapPin, Phone, Radio } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export function ContactPage() {
  const { data } = usePlatform();
  const contact = data.settings.contact_info;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  const mailtoHref = `mailto:${contact?.email || 'info@jalsasalana.org'}?subject=${encodeURIComponent(
    `[Jalsa 2027 Enquiry] ${subject}`
  )}&body=${encodeURIComponent(
    `From: ${fullName} (${email}${phone ? `, ${phone}` : ''})\n\n${message}`
  )}`;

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
                  <a
                    href={`mailto:${contact?.email || 'info@jalsasalana.org'}`}
                    className="font-medium hover:text-[#C5A24F]"
                  >
                    {contact?.email || 'info@jalsasalana.org'}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C5A24F] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#F7F4EA]/60">Telephone</p>
                  <a href="tel:+256776131529" className="font-medium hover:text-[#C5A24F]">
                    {contact?.phone || '+256 776 131529'}
                  </a>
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
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#0B5944] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#063C30]">
                Enquiry Ready for Secretariat
              </h2>
              <p className="text-sm text-[#172A26]/75 max-w-md mx-auto">
                Click below to send your formatted enquiry directly to{' '}
                <strong>{contact?.email || 'info@jalsasalana.org'}</strong> or reach our desk on{' '}
                <strong>+256 776 131529</strong>.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a
                  href={mailtoHref}
                  className="px-4 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-2 hover:bg-[#0B5944]"
                >
                  <Mail className="w-4 h-4" />
                  <span>Open Email Draft</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setFullName('');
                    setEmail('');
                    setPhone('');
                    setSubject('');
                    setMessage('');
                  }}
                  className="px-4 py-2.5 bg-[#F7F4EA] border border-[#063C30]/15 text-[#063C30] text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Write Another Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#063C30] hover:bg-[#0B5944] text-[#F7F4EA] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Prepare Enquiry
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
