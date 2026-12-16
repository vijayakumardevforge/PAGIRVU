import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';

export const ContactPage: React.FC = () => {
  const { runAsyncAction } = useDemoApp();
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
      setError('Please complete all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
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
            Contact &amp; Support
          </span>
          <h1 className="mt-2 text-3xl font-bold text-navy-900">Get in Touch</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#64716D]">
            Questions about organisation onboarding, verification documentation, or pilot review?
            Send a message using this simulated contact form.
          </p>

          <div className="mt-6 space-y-4 rounded-[10px] border border-[#E5E9E6] bg-white p-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">Support Email (Demo)</p>
                <p className="text-xs text-[#64716D]">support@pagirvu.demo</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">Coordination Desk</p>
                <p className="text-xs text-[#64716D]">+91 44 2000 1234 (Mon–Sat, 9 AM – 6 PM)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-forest-800" />
              <div>
                <p className="font-medium text-navy-900">Platform Office (Fictional)</p>
                <p className="text-xs text-[#64716D]">Chennai, Tamil Nadu</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
          >
            <h2 className="text-lg font-semibold text-navy-900">Send an Inquiry</h2>
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">Your Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">Email Address *</label>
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
                Organisation Name (Optional)
              </label>
              <input
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder="Company, caterer, or trust name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Subject *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder="Verification inquiry or support request"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm focus:border-forest-700 focus:outline-none"
                placeholder="Write your message..."
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              <Send className="h-4 w-4" />
              Submit Message
            </button>
          </form>

          {submittedMessages.length > 0 && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Submitted Inquiries Saved ({submittedMessages.length})
              </div>
              <ul className="mt-2 space-y-1">
                {submittedMessages.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    • <strong>{item.subject}</strong> — from {item.name} ({item.email})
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
