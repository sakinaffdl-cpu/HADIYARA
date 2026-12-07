import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { LuxuryImage } from '../components/LuxuryImage';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { formatCurrency, getVariationEffectivePrice } from '../lib/formatters';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { publishedProducts, addToCart, settings } = useStore();
  const { wishlistIds, toggleWishlist } = useAuth();

  const product = useMemo(
    () => publishedProducts.find((p) => p.slug === slug || p.id === slug),
    [publishedProducts, slug]
  );

  const [selectedVariationIdx, setSelectedVariationIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariationIdx(0);
    setSelectedImageIdx(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#2B211B] mb-3">
          Handbag Not Found
        </h1>
        <p className="text-sm text-[#7D7065] mb-8">
          This silhouette may have been archived or moved to a seasonal collection.
        </p>
        <Link
          to="/shop"
          className="px-7 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const variations = product.variations || [];
  const activeVariation = variations[selectedVariationIdx] || variations[0];
  const galleryImages =
    activeVariation?.images?.length > 0 ? activeVariation.images : [''];
  const mainImage = galleryImages[selectedImageIdx] || galleryImages[0] || '';
  const pricing = getVariationEffectivePrice(product, activeVariation);
  const stock = activeVariation?.stock ?? 0;
  const isWishlisted = wishlistIds.includes(product.id);

  const relatedProducts = publishedProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 3);

  const handleVariationSelect = (idx: number) => {
    setSelectedVariationIdx(idx);
    setSelectedImageIdx(0);
    setQuantity(1);
  };

  const handleBuyNow = () => {
    if (!activeVariation || stock <= 0) return;
    addToCart(product, activeVariation, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#7D7065] mb-8">
        <Link to="/" className="hover:text-[#2B211B]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/shop" className="hover:text-[#2B211B]">Shop</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#2B211B] truncate">{product.name}</span>
      </nav>

      {/* Main Split Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Variation-Driven Image Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-28 space-y-4">
          <div className="aspect-[4/3] bg-[#F3EFE8] border border-[#E4DDD3] overflow-hidden">
            <LuxuryImage
              src={mainImage}
              alt={`${product.name} in ${activeVariation?.colorName || ''}`}
              fallbackTitle={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${activeVariation?.variationId}-img-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`aspect-[4/3] bg-[#F3EFE8] border overflow-hidden cursor-pointer ${
                    idx === selectedImageIdx
                      ? 'border-[#2B211B] ring-1 ring-[#2B211B]'
                      : 'border-[#E4DDD3] opacity-75 hover:opacity-100'
                  }`}
                >
                  <LuxuryImage
                    src={imgUrl}
                    alt={`${product.name} ${activeVariation?.colorName} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="pb-6 border-b border-[#E4DDD3]">
            <div className="flex items-center justify-between gap-4 mb-2">
              <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] font-medium">
                {product.categoryName}
              </p>
              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                className="inline-flex items-center gap-1.5 text-xs text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#2B211B] text-[#2B211B]' : ''}`} />
                {isWishlisted ? 'Saved' : 'Save'}
              </button>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#2B211B] leading-tight mb-3">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#2B211B]">
                {formatCurrency(pricing.active)}
              </span>
              {pricing.sale && (
                <>
                  <span className="text-base text-[#8C7E70] line-through">
                    {formatCurrency(pricing.regular)}
                  </span>
                  <span className="text-xs text-[#5D6351] font-medium">
                    Save {formatCurrency(pricing.regular - pricing.sale)}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#7D7065] mt-1">Inclusive of all taxes</p>
          </div>

          <p className="text-sm text-[#4A3E36] leading-relaxed">
            {product.description}
          </p>

          {/* Colour Variation Selector */}
          <div className="py-5 border-y border-[#E4DDD3]">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="text-[#5C4F45] uppercase tracking-wider">
                Selected Shade:{' '}
                <strong className="text-[#2B211B] font-semibold">
                  {activeVariation?.colorName}
                </strong>
              </span>
              <span
                className={`tabular-nums font-medium ${
                  stock === 0
                    ? 'text-[#8E3B2E]'
                    : stock <= 5
                      ? 'text-[#9A6324]'
                      : 'text-[#4B533E]'
                }`}
              >
                {stock === 0
                  ? 'Out of Stock'
                  : stock <= 5
                    ? `Only ${stock} left`
                    : `In Stock (${stock} available)`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {variations.map((variation, idx) => {
                const selected = idx === selectedVariationIdx;
                return (
                  <button
                    key={variation.variationId}
                    type="button"
                    onClick={() => handleVariationSelect(idx)}
                    aria-label={`Choose colour ${variation.colorName}`}
                    aria-pressed={selected}
                    className={`flex items-center gap-2.5 px-3.5 py-2 border text-xs transition-all cursor-pointer ${
                      selected
                        ? 'border-[#2B211B] bg-[#F3EFE8] text-[#2B211B] font-medium'
                        : 'border-[#DED5C9] bg-[#FAF8F5] text-[#5C4F45] hover:border-[#8C7E70]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-[#CFC5B8]"
                      style={{ backgroundColor: variation.colorCode }}
                    />
                    <span>{variation.colorName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs uppercase tracking-wider text-[#5C4F45]">Quantity</span>
              <div className="flex items-center border border-[#D8CFC3]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#2B211B] hover:bg-[#F3EFE8] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-12 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#2B211B] hover:bg-[#F3EFE8] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={stock <= 0}
                onClick={() => {
                  if (activeVariation) {
                    addToCart(product, activeVariation, quantity);
                  }
                }}
                className="h-12 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#BFB5A8] disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                {stock > 0 ? 'Add to Bag' : 'Sold Out'}
              </button>
              <button
                type="button"
                disabled={stock <= 0}
                onClick={handleBuyNow}
                className="h-12 border border-[#2B211B] text-[#2B211B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#EAE3D8] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>
          </div>

          {/* Specifications */}
          <div className="pt-4 space-y-4 border-t border-[#E4DDD3] text-sm">
            <div>
              <h2 className="font-serif text-lg text-[#2B211B] mb-1">
                Material & Hardware
              </h2>
              <p className="text-[#5C4F45]">{product.material}</p>
            </div>
            <div>
              <h2 className="font-serif text-lg text-[#2B211B] mb-1">
                Dimensions
              </h2>
              <p className="text-[#5C4F45] tabular-nums">{product.dimensions}</p>
            </div>
            {product.careInstructions && (
              <div>
                <h2 className="font-serif text-lg text-[#2B211B] mb-1">
                  Leather Care
                </h2>
                <p className="text-[#5C4F45]">{product.careInstructions}</p>
              </div>
            )}

            <div className="pt-4 border-t border-[#EFEAE2] space-y-2.5 text-xs text-[#5C4F45]">
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#5D6351]" />
                Free insured delivery above ₹{settings.freeShippingThreshold.toLocaleString('en-IN')}
              </p>
              <p className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#5D6351]" />
                14-day effortless returns in original dust bag
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#5D6351]" />
                2-year hardware and stitch craftsmanship warranty
              </p>
              <p className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#5D6351]" />
                Ships in a signature Maison Solène linen dust bag & rigid keepsake box
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E4DDD3]">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
                Complete the Capsule
              </p>
              <h2 className="font-serif text-3xl text-[#2B211B]">
                You May Also Cherish
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs tracking-[0.16em] uppercase text-[#2B211B] border-b border-[#2B211B] pb-0.5"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
