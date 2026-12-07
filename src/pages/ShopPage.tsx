import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../contexts/StoreContext';
import { getVariationEffectivePrice } from '../lib/formatters';

type SortOption = 'newest' | 'popularity' | 'price-asc' | 'price-desc';

export function ShopPage() {
  const { publishedProducts, categories, catalogLoading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSort = (searchParams.get('sort') as SortOption) || 'popularity';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedColor, setSelectedColor] = useState('all');
  const [priceRange, setPriceRange] = useState<'all' | 'under-22' | '22-32' | 'above-32'>('all');
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(9);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    const urlSort = searchParams.get('sort') as SortOption | null;
    if (urlSort) setSortBy(urlSort);
  }, [searchParams]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of publishedProducts) {
      for (const v of p.variations) {
        if (!map.has(v.colorName)) {
          map.set(v.colorName, v.colorCode);
        }
      }
    }
    return Array.from(map.entries()).map(([name, code]) => ({ name, code }));
  }, [publishedProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const list = publishedProducts.filter((product) => {
      if (selectedCategory !== 'all') {
        const catObj = categories.find((c) => c.slug === selectedCategory);
        const matchesCat =
          product.categoryId === selectedCategory ||
          (catObj && product.categoryId === catObj.id) ||
          product.categoryName.toLowerCase().replace(/\s+/g, '-') === selectedCategory;
        if (!matchesCat) return false;
      }

      if (selectedColor !== 'all') {
        const hasColor = product.variations.some((v) => v.colorName === selectedColor);
        if (!hasColor) return false;
      }

      const activePrice = getVariationEffectivePrice(product, product.variations[0]).active;
      if (priceRange === 'under-22' && activePrice >= 22000) return false;
      if (priceRange === '22-32' && (activePrice < 22000 || activePrice > 32000)) return false;
      if (priceRange === 'above-32' && activePrice <= 32000) return false;

      if (q) {
        const match =
          product.name.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.categoryName.toLowerCase().includes(q) ||
          product.variations.some((v) => v.colorName.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'popularity') {
        return (b.popularityScore || 0) - (a.popularityScore || 0);
      }
      if (sortBy === 'price-asc') {
        const pa = getVariationEffectivePrice(a, a.variations[0]).active;
        const pb = getVariationEffectivePrice(b, b.variations[0]).active;
        return pa - pb;
      }
      if (sortBy === 'price-desc') {
        const pa = getVariationEffectivePrice(a, a.variations[0]).active;
        const pb = getVariationEffectivePrice(b, b.variations[0]).active;
        return pb - pa;
      }
      // newest
      return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
    });

    return sorted;
  }, [publishedProducts, categories, selectedCategory, selectedColor, priceRange, sortBy, searchTerm]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    setVisibleCount(9);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams);
  };

  const clearFilters = () => {
    setSelectedCategory('all');
    setSelectedColor('all');
    setPriceRange('all');
    setSearchTerm('');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Header */}
      <div className="pb-8 border-b border-[#E4DDD3] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
            Maison Solène Catalogue
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#2B211B]">
            The Handbag Collection
          </h1>
        </div>
        <p className="text-sm text-[#7D7065] tabular-nums">
          Showing {displayedProducts.length} of {filteredProducts.length} pieces
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="py-6 border-b border-[#E4DDD3] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCategorySelect('all')}
              className={`px-4 py-2 text-xs font-medium tracking-wider uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#2B211B] text-[#FAF8F5] border-[#2B211B]'
                  : 'bg-[#FAF8F5] text-[#5C4F45] border-[#DED5C9] hover:border-[#2B211B]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.slug)}
                className={`px-4 py-2 text-xs font-medium tracking-wider uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.slug
                    ? 'bg-[#2B211B] text-[#FAF8F5] border-[#2B211B]'
                    : 'bg-[#FAF8F5] text-[#5C4F45] border-[#DED5C9] hover:border-[#2B211B]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7D7065] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bags or shades..."
                aria-label="Search products"
                className="pl-9 pr-4 py-2 border border-[#DED5C9] bg-[#FAF8F5] text-sm text-[#2B211B] placeholder:text-[#96897B] focus:outline-none focus:border-[#2B211B] w-full sm:w-56"
              />
            </div>

            <div className="flex items-center gap-2 border border-[#DED5C9] bg-[#FAF8F5] px-3 py-2">
              <SlidersHorizontal className="w-4 h-4 text-[#7D7065]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="bg-transparent text-xs uppercase tracking-wider text-[#2B211B] focus:outline-none cursor-pointer"
              >
                <option value="popularity">Sort: Popularity</option>
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Colour & Price Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs uppercase tracking-wider text-[#7D7065] mr-1">
              Shade:
            </span>
            <button
              type="button"
              onClick={() => setSelectedColor('all')}
              className={`px-3 py-1 text-xs border cursor-pointer ${
                selectedColor === 'all'
                  ? 'border-[#2B211B] bg-[#F3EFE8] text-[#2B211B] font-medium'
                  : 'border-[#E4DDD3] text-[#7D7065] hover:text-[#2B211B]'
              }`}
            >
              Any
            </button>
            {availableColors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedColor(c.name)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border cursor-pointer ${
                  selectedColor === c.name
                    ? 'border-[#2B211B] bg-[#F3EFE8] text-[#2B211B] font-medium'
                    : 'border-[#E4DDD3] text-[#5C4F45] hover:border-[#8C7E70]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-[#CFC5B8]"
                  style={{ backgroundColor: c.code }}
                />
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-[#7D7065] mr-1">
              Price:
            </span>
            {[
              { id: 'all', label: 'All' },
              { id: 'under-22', label: 'Under ₹22,000' },
              { id: '22-32', label: '₹22,000 – ₹32,000' },
              { id: 'above-32', label: 'Above ₹32,000' },
            ].map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setPriceRange(tier.id as typeof priceRange)}
                className={`px-3 py-1 text-xs border cursor-pointer ${
                  priceRange === tier.id
                    ? 'border-[#2B211B] bg-[#F3EFE8] text-[#2B211B] font-medium'
                    : 'border-[#E4DDD3] text-[#5C4F45] hover:border-[#8C7E70]'
                }`}
              >
                {tier.label}
              </button>
            ))}

            {(selectedCategory !== 'all' ||
              selectedColor !== 'all' ||
              priceRange !== 'all' ||
              searchTerm) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs text-[#8E3B2E] hover:underline ml-2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {catalogLoading ? (
        <div className="py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="border border-[#E4DDD3] bg-[#F3EFE8] h-96 animate-pulse" />
          ))}
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="py-20 text-center border border-[#E4DDD3] bg-[#F3EFE8] mt-10 px-6">
          <h2 className="font-serif text-3xl text-[#2B211B] mb-2">
            No matching handbags found
          </h2>
          <p className="text-sm text-[#7D7065] mb-6">
            Adjust your shade, category, or price filters to explore our full leather archive.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-6 py-3 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest cursor-pointer"
          >
            View All Handbags
          </button>
        </div>
      ) : (
        <>
          <div className="py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {filteredProducts.length > displayedProducts.length && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 6)}
                className="px-8 py-3.5 border border-[#2B211B] text-[#2B211B] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#2B211B] hover:text-[#FAF8F5] transition-colors cursor-pointer"
              >
                Load More Handbags
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
