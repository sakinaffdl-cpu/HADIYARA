import { Link } from 'react-router-dom';
import { ArrowRight, Award, RefreshCw, ShieldCheck, Star, Truck } from 'lucide-react';
import { LuxuryImage } from '../components/LuxuryImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../contexts/StoreContext';
import { TESTIMONIAL_ITEMS } from '../data/seedCatalog';

export function HomePage() {
  const { publishedProducts, categories, settings } = useStore();

  const bestsellers = publishedProducts
    .filter((p) => p.isBestseller)
    .slice(0, 6);
  const newArrivals = publishedProducts
    .filter((p) => p.isNewArrival)
    .slice(0, 3);

  const displayedBestsellers =
    bestsellers.length > 0 ? bestsellers : publishedProducts.slice(0, 3);
  const displayedNewArrivals =
    newArrivals.length > 0 ? newArrivals : publishedProducts.slice(0, 3);

  return (
    <div>
      {/* B. Hero Banner — Split Editorial Layout */}
      <section className="border-b border-[#E4DDD3] bg-[#F5F1EA]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-6 sm:px-10 lg:px-12 py-14 lg:py-24 flex flex-col justify-center">
            <p className="text-xs tracking-[0.2em] uppercase text-[#5D6351] font-medium mb-4">
              Atelier Autumn Collection
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] font-medium text-[#2B211B] mb-5">
              {settings.heroHeadline}
            </h1>
            <p className="text-[15px] sm:text-base text-[#5C4F45] leading-relaxed mb-8 max-w-md">
              {settings.heroSubheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="px-7 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] transition-colors inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
              >
                Shop Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/about"
                className="px-6 py-3.5 border border-[#2B211B] text-[#2B211B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#EAE3D8] transition-colors whitespace-nowrap shrink-0"
              >
                Explore More
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[360px] lg:min-h-[600px] bg-[#EAE3D8] overflow-hidden">
            <LuxuryImage
              src={settings.heroImageUrl}
              alt="Maison Solène luxury women's leather handbag campaign"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* C. Shopping Benefits */}
      <section className="border-b border-[#E4DDD3] bg-[#FAF8F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[
              {
                icon: Truck,
                title: 'Free Shipping',
                desc: `Complimentary delivery above ₹${settings.freeShippingThreshold.toLocaleString('en-IN')}`,
              },
              {
                icon: ShieldCheck,
                title: 'Secure Payments',
                desc: 'Encrypted Razorpay UPI, cards & Cash on Delivery',
              },
              {
                icon: RefreshCw,
                title: 'Easy Returns',
                desc: '14-day complimentary doorstep return & exchange',
              },
              {
                icon: Award,
                title: 'Premium Quality',
                desc: 'Full-grain Italian calfskin & solid brass fittings',
              },
            ].map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 border border-[#E4DDD3] bg-[#F3EFE8] flex items-center justify-center shrink-0 text-[#2B211B]">
                    <Icon className="w-4 h-4 stroke-[1.5]" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-medium text-[#2B211B] leading-tight">
                      {benefit.title}
                    </h2>
                    <p className="text-xs text-[#7D7065] mt-1 leading-relaxed">
                      {benefit.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* D. Shop by Categories */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
              Curated Silhouettes
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B]">
              Shop by Categories
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs tracking-[0.16em] uppercase text-[#2B211B] border-b border-[#2B211B] pb-0.5 hover:text-[#5D6351] hover:border-[#5D6351] transition-colors self-start sm:self-auto"
          >
            View All Silhouettes
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 sm:gap-8">
          {categories.slice(0, 6).map((category) => (
            <Link
              key={category.id}
              to={`/shop?category=${category.slug}`}
              className="group flex flex-col items-center text-center"
            >
              <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden border border-[#E4DDD3] bg-[#F3EFE8] p-1.5 transition-transform duration-300 group-hover:-translate-y-1">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <LuxuryImage
                    src={category.imageUrl}
                    alt={category.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </div>
              <span className="mt-4 font-serif text-lg text-[#2B211B] group-hover:text-[#5D6351] transition-colors">
                {category.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* E. Bestselling Products */}
      <section className="py-16 sm:py-20 bg-[#F4F0E9] border-y border-[#E4DDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
                Most Coveted
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B]">
                Bestselling Handbags
              </h2>
            </div>
            <Link
              to="/shop?sort=popularity"
              className="text-xs tracking-[0.16em] uppercase text-[#2B211B] border-b border-[#2B211B] pb-0.5 hover:text-[#5D6351] hover:border-[#5D6351] transition-colors self-start sm:self-auto"
            >
              Shop Bestsellers
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayedBestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* F. Editorial Promotional Banner */}
      <section className="relative min-h-[420px] sm:min-h-[480px] flex items-center overflow-hidden bg-[#231B16]">
        <LuxuryImage
          src={settings.promoImageUrl}
          alt={settings.promoHeadline}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E1713]/85 via-[#1E1713]/55 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-xl text-[#FAF8F5]">
            <p className="text-xs tracking-[0.2em] uppercase text-[#D8CFC3] mb-3">
              Limited Atelier Release
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.1] mb-4">
              {settings.promoHeadline}
            </h2>
            <p className="text-sm sm:text-base text-[#E6DDD1] leading-relaxed mb-8">
              {settings.promoSubheadline}
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#FAF8F5] text-[#2B211B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#EAE3D8] transition-colors"
            >
              Shop Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* G. New Arrivals */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
              Fresh from the Bench
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B]">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?sort=newest"
            className="text-xs tracking-[0.16em] uppercase text-[#2B211B] border-b border-[#2B211B] pb-0.5 hover:text-[#5D6351] hover:border-[#5D6351] transition-colors self-start sm:self-auto"
          >
            Explore New Arrivals
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayedNewArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* H. Customer Testimonials */}
      <section className="py-16 sm:py-20 bg-[#F4F0E9] border-y border-[#E4DDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
              Client Reflections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B]">
              Carried Around the World
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {TESTIMONIAL_ITEMS.map((item) => (
              <blockquote
                key={item.id}
                className="bg-[#FAF8F5] border border-[#E4DDD3] p-7 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#8C6D46] mb-4" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#4A3E36] leading-relaxed">
                    "{item.quote}"
                  </p>
                </div>

                <div className="flex items-center gap-3.5 pt-4 border-t border-[#EFEAE2]">
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E4DDD3] shrink-0">
                    <LuxuryImage
                      src={item.avatar}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-serif text-lg text-[#2B211B] leading-none">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#7D7065] mt-1">{item.location}</p>
                  </div>
                </div>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* I. Brand Story */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#F3EFE8] border border-[#E4DDD3] overflow-hidden">
            <LuxuryImage
              src={settings.storyImageUrl}
              alt="Artisan leathercraft in the Maison Solène workshop"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6">
            <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-3">
              The Atelier Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B] mb-5">
              {settings.storyHeadline}
            </h2>
            <p className="text-[15px] text-[#5C4F45] leading-relaxed mb-8">
              {settings.storyText}
            </p>
            <Link
              to="/about"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 border border-[#2B211B] text-[#2B211B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#2B211B] hover:text-[#FAF8F5] transition-colors"
            >
              Explore Our Story
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
