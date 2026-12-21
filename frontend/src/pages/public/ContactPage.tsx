import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';

export const ContactPage: React.FC = () => {
  const { runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedMessages, setSubmittedMessages] = useState<
    { id: string; subject: string; name: string; email: string }[]
  >([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setError(tr('Please complete all required fields.', 'அனைத்து அவசியமான தகவல்களையும் நிரப்பவும்.'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(tr('Please enter a valid email address.', 'சரியான Email முகவரியை உள்ளிடவும்.'));
      return;
    }
    const ok = await runAsyncAction(
      () =>
        pagirvuApiService.submitContactForm({
          name,
          email,
          organisationName,
          subject,
          message,
        }),
      { skipSync: true },
    );
    if (ok) {
      setSubmittedMessages((prev) => [
        {
          id: `${Date.now()}`,
          subject: subject.trim(),
          name: name.trim(),
          email: email.trim(),
        },
        ...prev,
      ]);
      setName('');
      setEmail('');
      setOrganisationName('');
      setSubject('');
      setMessage('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
            {tr('Contact & Support', 'தொடர்பு & உதவி')}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-navy-900">
            {tr('Get in Touch', 'தொடர்பு கொள்ளுங்கள்')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64716D]">
            {tr(
              'Questions about organisation onboarding, verification documentation, or support? Send a message using the form alongside.',
              'நிறுவனப் பதிவு, Verification ஆவணங்கள் அல்லது உதவி பற்றிய கேள்விகளுக்கு இங்கே உள்ள படிவத்தில் செய்தி அனுப்பவும்.',
            )}
          </p>

          <div className="mt-6 space-y-4 rounded-[10px] border border-[#E5E9E6] bg-white p-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">{tr('Support Email', 'உதவி Email')}</p>
                <p className="text-xs text-[#64716D]">support@pagirvu.org</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">{tr('Coordination Desk', 'ஒருங்கிணைப்பு உதவி எண்')}</p>
                <p className="text-xs text-[#64716D]">
                  +91 44 2000 1234 ({tr('Mon–Sat, 9 AM – 6 PM', 'திங்கள்–சனி, காலை 9 – மாலை 6')})
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">{tr('Coordination Office', 'அலுவலகம்')}</p>
                <p className="text-xs text-[#64716D]">{tr('Chennai, Tamil Nadu', 'சென்னை, தமிழ்நாடு')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
          >
            <h2 className="text-lg font-semibold text-navy-900">
              {tr('Send an Inquiry', 'செய்தி அனுப்பவும்')}
            </h2>
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Your Name *', 'உங்கள் பெயர் *')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder={tr('Enter full name', 'முழுப் பெயரை உள்ளிடவும்')}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Email {tr('Address *', 'முகவரி *')}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="name@organisation.org"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Organisation Name (Optional)', 'நிறுவன பெயர் (விருப்பம்)')}
              </label>
              <input
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder={tr('Company, caterer, or trust name', 'நிறுவனம் அல்லது Trust பெயர்')}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Subject *', 'தலைப்பு *')}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder={tr('Verification inquiry or support request', 'Verification அல்லது உதவி குறித்த தலைப்பு')}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Message *', 'செய்தி *')}
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder={tr('Write your message...', 'உங்கள் செய்தியை இங்கே எழுதவும்...')}
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              <Send className="h-4 w-4" />
              {tr('Submit Message', 'செய்தி அனுப்பு')}
            </button>
          </form>

          {submittedMessages.length > 0 && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                {tr(
                  `Submitted Inquiries Saved (${submittedMessages.length})`,
                  `செய்திகள் சேமிக்கப்பட்டன (${submittedMessages.length})`,
                )}
              </div>
              <ul className="mt-2 space-y-1">
                {submittedMessages.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    • <strong>{item.subject}</strong> — {item.name} ({item.email})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
