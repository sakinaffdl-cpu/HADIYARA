import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { formatCurrency, getVariationEffectivePrice } from '../lib/formatters';
import { LuxuryImage } from './LuxuryImage';

export function SearchModal() {
  const { publishedProducts, isSearchOpen, setIsSearchOpen } = useStore();
  const [queryText, setQueryText] = useState('');

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return publishedProducts.slice(0, 4);
    return publishedProducts.filter((p) => {
      const matchesName = p.name.toLowerCase().includes(q);
      const matchesCat = p.categoryName.toLowerCase().includes(q);
      const matchesMaterial = p.material.toLowerCase().includes(q);
      const matchesColour = p.variations.some((v) =>
        v.colorName.toLowerCase().includes(q)
      );
      return matchesName || matchesCat || matchesMaterial || matchesColour;
    });
  }, [publishedProducts, queryText]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      <div
        className="fixed inset-0 bg-[#2B211B]/45 backdrop-blur-xs"
        onClick={() => setIsSearchOpen(false)}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search handbags"
        className="relative z-10 w-full max-w-2xl bg-[#FAF8F5] border border-[#E4DDD3] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E4DDD3]">
          <Search className="w-5 h-5 text-[#7D7065]" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by silhouette, leather, or shade (e.g. Espresso, Tote, Olive)..."
            className="flex-1 bg-transparent text-sm text-[#2B211B] placeholder:text-[#96897B] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#EFEAE2]">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#7D7065]">
              No handbags matched "{queryText}". Try searching for Tote, Shoulder, Olive, or Taupe.
            </div>
          ) : (
            results.map((product) => {
              const firstVar = product.variations[0];
              const pricing = getVariationEffectivePrice(product, firstVar);
              return (
                <Link
                  key={product.id}
                  to={`/product/${product.slug}`}
                  onClick={() => setIsSearchOpen(false)}
                  className="flex items-center gap-4 p-4 hover:bg-[#F3EFE8] transition-colors"
                >
                  <div className="w-16 h-14 bg-[#F3EFE8] border border-[#E4DDD3] shrink-0 overflow-hidden">
                    <LuxuryImage
                      src={firstVar?.images?.[0] || ''}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#7D7065]">{product.categoryName}</p>
                    <h4 className="font-serif text-lg text-[#2B211B] truncate">{product.name}</h4>
                  </div>
                  <span className="text-sm font-medium text-[#2B211B] tabular-nums">
                    {formatCurrency(pricing.active)}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
