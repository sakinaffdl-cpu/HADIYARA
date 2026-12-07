import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowRight, Check } from 'lucide-react';
import { db } from '../lib/firebase';
import { useStore } from '../contexts/StoreContext';

export function Footer() {
  const { settings } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || cleaned.length > 200) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    try {
      const subscriberId = cleaned.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      await setDoc(doc(db, 'newsletter', subscriberId), {
        email: cleaned,
        createdAt: serverTimestamp(),
      });
      setStatus('success');
      setMessage('Thank you for joining the Maison Solène atelier list.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Unable to subscribe right now. Please try again.');
    }
  };

  return (
    <footer className="bg-[#231B16] text-[#EDE6DA] border-t border-[#382C25]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-14 border-b border-[#3A2E27]">
          {/* Newsletter Column */}
          <div className="lg:col-span-5">
            <p className="text-xs tracking-[0.18em] uppercase text-[#B5A798] mb-3">
              Private Atelier Notes
            </p>
            <h3 className="font-serif text-3xl text-[#FAF8F5] mb-3">
              Receive seasonal capsule previews
            </h3>
            <p className="text-sm text-[#C7BCB0] leading-relaxed mb-6 max-w-md">
              Be the first to discover limited-run Italian leather editions, private trunk shows, and care guides.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Email address for newsletter"
                className="flex-1 bg-[#2E241E] border border-[#4A3C33] px-4 py-3 text-sm text-[#FAF8F5] placeholder:text-[#96897B] focus:outline-none focus:border-[#D5C6B4]"
                required
              />
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="px-6 py-3 bg-[#FAF8F5] text-[#231B16] text-xs font-medium tracking-widest uppercase hover:bg-[#E7DED1] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {status === 'submitting' ? 'Joining...' : 'Subscribe'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
            {status === 'success' && (
              <p className="mt-3 text-xs text-[#C5D1B8] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {message}
              </p>
            )}
            {status === 'error' && (
              <p className="mt-3 text-xs text-[#E8A598]">{message}</p>
            )}
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h4 className="font-serif text-lg text-[#FAF8F5] mb-4">Collections</h4>
              <ul className="space-y-2.5 text-sm text-[#C7BCB0]">
                <li><Link to="/shop" className="hover:text-[#FAF8F5] transition-colors">All Handbags</Link></li>
                <li><Link to="/shop?category=tote-bags" className="hover:text-[#FAF8F5] transition-colors">Tote Bags</Link></li>
                <li><Link to="/shop?category=shoulder-bags" className="hover:text-[#FAF8F5] transition-colors">Shoulder Bags</Link></li>
                <li><Link to="/shop?category=sling-bags" className="hover:text-[#FAF8F5] transition-colors">Sling Bags</Link></li>
                <li><Link to="/shop?category=clutches" className="hover:text-[#FAF8F5] transition-colors">Evening Clutches</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-serif text-lg text-[#FAF8F5] mb-4">Client Care</h4>
              <ul className="space-y-2.5 text-sm text-[#C7BCB0]">
                <li><Link to="/about" className="hover:text-[#FAF8F5] transition-colors">Our Craftsmanship</Link></li>
                <li><Link to="/contact" className="hover:text-[#FAF8F5] transition-colors">Contact Concierge</Link></li>
                <li><Link to="/account" className="hover:text-[#FAF8F5] transition-colors">Track Your Order</Link></li>
                <li><Link to="/about#shipping" className="hover:text-[#FAF8F5] transition-colors">Shipping & Returns</Link></li>
                <li><Link to="/admin" className="hover:text-[#FAF8F5] transition-colors">Atelier Admin</Link></li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h4 className="font-serif text-lg text-[#FAF8F5] mb-4">Atelier</h4>
              <div className="space-y-2.5 text-sm text-[#C7BCB0]">
                <p>{settings.atelierAddress || '14 Kala Ghoda Heritage Lane, Mumbai'}</p>
                <p>{settings.supportEmail}</p>
                <p>{settings.supportPhone || '+91 22 4890 3120'}</p>
                <div className="pt-2 flex items-center gap-4 text-xs tracking-wider uppercase text-[#B5A798]">
                  <a href="#instagram" onClick={(e) => e.preventDefault()} className="hover:text-[#FAF8F5]">Instagram</a>
                  <a href="#pinterest" onClick={(e) => e.preventDefault()} className="hover:text-[#FAF8F5]">Pinterest</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C8F82]">
          <p>© {new Date().getFullYear()} {settings.brandName}. Crafted for enduring elegance.</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] tracking-wider uppercase text-[#B5A798]">
            <span>Razorpay</span>
            <span aria-hidden="true">·</span>
            <span>UPI</span>
            <span aria-hidden="true">·</span>
            <span>Visa & Mastercard</span>
            <span aria-hidden="true">·</span>
            <span>Cash on Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
