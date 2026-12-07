import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { db } from '../lib/firebase';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      setErrorMsg('Please fill out your name, email, and inquiry message.');
      return;
    }

    setSubmitting(true);
    try {
      const msgId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'contactMessages', msgId), {
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 200),
        subject: (subject.trim() || 'Client Concierge Inquiry').slice(0, 180),
        message: message.trim().slice(0, 2000),
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setErrorMsg('Unable to send your message right now. Please email us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="max-w-2xl mb-12">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5D6351] mb-2">
          Private Client Concierge
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#2B211B] mb-4">
          Speak with Our Atelier
        </h1>
        <p className="text-sm sm:text-base text-[#5C4F45] leading-relaxed">
          Whether you are seeking leather shade guidance, bespoke monogramming, or assistance with an existing order, our concierge team responds within one business day.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6 border border-[#E4DDD3] bg-[#F3EFE8] p-7">
          <div className="flex items-start gap-3.5">
            <MapPin className="w-5 h-5 text-[#5D6351] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-serif text-xl text-[#2B211B]">Flagship Salon</h2>
              <p className="text-sm text-[#5C4F45] mt-1">
                {settings.atelierAddress || '14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Mail className="w-5 h-5 text-[#5D6351] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-serif text-xl text-[#2B211B]">Concierge Email</h2>
              <p className="text-sm text-[#5C4F45] mt-1">{settings.supportEmail}</p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Phone className="w-5 h-5 text-[#5D6351] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-serif text-xl text-[#2B211B]">Telephone</h2>
              <p className="text-sm text-[#5C4F45] mt-1">
                {settings.supportPhone || '+91 22 4890 3120'}
              </p>
              <p className="text-xs text-[#7D7065] mt-0.5">
                Monday – Saturday, 10:30 AM – 7:30 PM IST
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 border border-[#E4DDD3] bg-[#FAF8F5] p-7 sm:p-9">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#4B533E] mx-auto" />
              <h2 className="font-serif text-3xl text-[#2B211B]">
                Message Received
              </h2>
              <p className="text-sm text-[#5C4F45] max-w-md mx-auto">
                Thank you for writing to Maison Solène. A client advisor will reply to your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 px-6 py-2.5 border border-[#2B211B] text-xs uppercase tracking-widest cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Shade inquiry, order assistance, private appointment..."
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              {errorMsg && <p className="text-xs text-[#8E3B2E]">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
