import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { formatCurrency, getVariationEffectivePrice } from '../lib/formatters';
import type { Product } from '../types/ecommerce';
import { LuxuryImage } from './LuxuryImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { wishlistIds, toggleWishlist } = useAuth();
  const { addToCart, setQuickViewProduct } = useStore();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const variations = product.variations || [];
  const activeVariation = variations[selectedIndex] || variations[0];
  const displayImage = activeVariation?.images?.[0] || '';
  const pricing = getVariationEffectivePrice(product, activeVariation);
  const isWishlisted = wishlistIds.includes(product.id);
  const isOutOfStock = !activeVariation || activeVariation.stock <= 0;

  const badgeLabel = product.isBestseller
    ? 'Bestseller'
    : product.isNewArrival
      ? 'New Arrival'
      : null;

  return (
    <article className="group flex flex-col bg-[#FAF8F5] border border-[#E7E0D6] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(43,33,27,0.12)]">
      {/* Media Container */}
      <div className="relative aspect-[4/3] bg-[#F3EFE8] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <LuxuryImage
            src={displayImage}
            alt={`${product.name} in ${activeVariation?.colorName || 'Classic'}`}
            fallbackTitle={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top Row Actions & Single Editorial Label */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          {badgeLabel ? (
            <span className="bg-[#FAF8F5]/92 backdrop-blur-xs px-2.5 py-1 text-[11px] tracking-[0.12em] uppercase text-[#2B211B] font-medium">
              {badgeLabel}
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              aria-label={`Quick view ${product.name}`}
              className="w-9 h-9 bg-[#FAF8F5]/92 backdrop-blur-xs text-[#2B211B] flex items-center justify-center hover:bg-[#2B211B] hover:text-[#FAF8F5] transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 stroke-[1.6]" />
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className={`w-9 h-9 backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-[#2B211B] text-[#FAF8F5]'
                  : 'bg-[#FAF8F5]/92 text-[#2B211B] hover:bg-[#2B211B] hover:text-[#FAF8F5]'
              }`}
            >
              <Heart className={`w-4 h-4 stroke-[1.6] ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#7D7065] mb-1.5">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{variations.length} {variations.length === 1 ? 'Shade' : 'Shades'}</span>
          </div>

          <Link to={`/product/${product.slug}`}>
            <h3 className="font-serif text-xl font-medium text-[#2B211B] group-hover:text-[#5D6351] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[15px] font-semibold text-[#2B211B]">
              {formatCurrency(pricing.active)}
            </span>
            {pricing.sale && (
              <span className="text-xs text-[#8C7E70] line-through">
                {formatCurrency(pricing.regular)}
              </span>
            )}
          </div>
        </div>

        {/* Swatches & Add to Cart */}
        <div className="pt-3 border-t border-[#EFEAE2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="group" aria-label="Available colours">
            {variations.map((variation, idx) => {
              const selected = idx === selectedIndex;
              return (
                <button
                  key={variation.variationId}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  title={variation.colorName}
                  aria-label={`Select colour ${variation.colorName}`}
                  aria-pressed={selected}
                  className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                    selected
                      ? 'ring-2 ring-offset-2 ring-[#2B211B] ring-offset-[#FAF8F5] scale-105'
                      : 'ring-1 ring-[#CFC5B8] hover:scale-105'
                  }`}
                  style={{ backgroundColor: variation.colorCode }}
                />
              );
            })}
            <span className="text-xs text-[#5C4F45] ml-1 truncate max-w-[95px]">
              {activeVariation?.colorName}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              if (activeVariation) {
                addToCart(product, activeVariation, 1);
              }
            }}
            className="px-3.5 py-2 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-wide hover:bg-[#43342B] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:bg-[#BFB5A8] disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {isOutOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
