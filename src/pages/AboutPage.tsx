import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../contexts/StoreContext';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <div>
      <section className="border-b border-[#E4DDD3] bg-[#F4F0E9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs tracking-[0.2em] uppercase text-[#5D6351] mb-3">
              Heritage & Leathercraft
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-[#2B211B] leading-tight mb-5">
              {settings.storyHeadline}
            </h1>
            <p className="text-base text-[#5C4F45] leading-relaxed mb-8">
              {settings.storyText}
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129]"
            >
              Discover the Collection
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] border border-[#E4DDD3] overflow-hidden">
            <LuxuryImage
              src={settings.storyImageUrl}
              alt="Maison Solène leather atelier"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section id="shipping" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
            Client Promises
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#2B211B]">
            Materials, Shipping & Returns
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border border-[#E4DDD3] bg-[#FAF8F5] p-7">
            <h3 className="font-serif text-2xl text-[#2B211B] mb-3">
              Vegetable-Tanned Hides
            </h3>
            <p className="text-sm text-[#5C4F45] leading-relaxed">
              We partner exclusively with LWG-certified tanneries producing full-grain calfskin and velvety suede that age naturally without synthetic coatings.
            </p>
          </div>

          <div className="border border-[#E4DDD3] bg-[#FAF8F5] p-7">
            <h3 className="font-serif text-2xl text-[#2B211B] mb-3">
              Insured Express Shipping
            </h3>
            <p className="text-sm text-[#5C4F45] leading-relaxed">
              Orders above ₹{settings.freeShippingThreshold.toLocaleString('en-IN')} ship complimentary via insured courier within 2–4 business days across India.
            </p>
          </div>

          <div className="border border-[#E4DDD3] bg-[#FAF8F5] p-7">
            <h3 className="font-serif text-2xl text-[#2B211B] mb-3">
              14-Day Easy Returns
            </h3>
            <p className="text-sm text-[#5C4F45] leading-relaxed">
              Unworn handbags in original keepsake packaging and dust bags are eligible for complimentary doorstep pickup and full refund or shade exchange within 14 days.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
