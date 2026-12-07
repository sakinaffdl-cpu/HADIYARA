import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../contexts/StoreContext';
import { formatCurrency } from '../lib/formatters';

export function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    appliedCoupon,
    couponError,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    const ok = await applyCoupon(couponInput);
    if (ok) setCouponInput('');
    setApplying(false);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <ShoppingBag className="w-12 h-12 stroke-[1.2] text-[#8C7E70] mx-auto mb-5" />
        <h1 className="font-serif text-4xl text-[#2B211B] mb-3">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#7D7065] mb-8 max-w-md mx-auto">
          Discover structured Italian leather totes, crescent shoulder bags, and evening clutches tailored for every occasion.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129]"
        >
          Continue Shopping
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-6 border-b border-[#E4DDD3] flex items-end justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
            Order Review
          </p>
          <h1 className="font-serif text-4xl text-[#2B211B]">Shopping Bag</h1>
        </div>
        <Link
          to="/shop"
          className="text-xs uppercase tracking-[0.16em] text-[#2B211B] border-b border-[#2B211B] pb-0.5"
        >
          Continue Shopping
        </Link>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 divide-y divide-[#E4DDD3] border-t border-b border-[#E4DDD3]">
          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.variationId}`}
              className="py-6 flex flex-col sm:flex-row gap-5 sm:items-center"
            >
              <Link
                to={`/product/${item.slug}`}
                className="w-28 h-24 bg-[#F3EFE8] border border-[#E4DDD3] shrink-0 overflow-hidden"
              >
                <LuxuryImage
                  src={item.imageUrl}
                  alt={`${item.productName} in ${item.colorName}`}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${item.slug}`}
                  className="font-serif text-xl text-[#2B211B] hover:text-[#5D6351]"
                >
                  {item.productName}
                </Link>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-[#5C4F45]">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#CFC5B8]"
                    style={{ backgroundColor: item.colorCode }}
                  />
                  <span>Shade: {item.colorName}</span>
                </div>
                <p className="mt-1.5 text-sm text-[#7D7065] tabular-nums">
                  Unit Price: {formatCurrency(item.price)}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6">
                <div className="flex items-center border border-[#D8CFC3]">
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQuantity(item.productId, item.variationId, item.quantity - 1)
                    }
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQuantity(item.productId, item.variationId, item.quantity + 1)
                    }
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-base font-semibold text-[#2B211B] tabular-nums min-w-[90px] text-right">
                  {formatCurrency(item.price * item.quantity)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId, item.variationId)}
                  aria-label="Remove item"
                  className="p-2 text-[#8C7E70] hover:text-[#8E3B2E] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Panel */}
        <div className="lg:col-span-4 bg-[#F3EFE8] border border-[#E4DDD3] p-6 sm:p-7 space-y-5">
          <h2 className="font-serif text-2xl text-[#2B211B] pb-4 border-b border-[#DED5C9]">
            Order Summary
          </h2>

          {/* Coupon Form */}
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wider text-[#5C4F45] block">
              Promotional Code
            </label>
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#FAF8F5] border border-[#5D6351] text-xs">
                <span className="flex items-center gap-2 text-[#4B533E] font-medium">
                  <Tag className="w-3.5 h-3.5" />
                  {appliedCoupon.code} applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#7D7065] hover:text-[#2B211B] cursor-pointer"
                  aria-label="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try SOLENE10"
                  className="flex-1 bg-[#FAF8F5] border border-[#DED5C9] px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#2B211B]"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="px-4 py-2 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  Apply
                </button>
              </form>
            )}
            {couponError && <p className="text-xs text-[#8E3B2E]">{couponError}</p>}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#DED5C9] text-sm">
            <div className="flex justify-between text-[#5C4F45]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#2B211B] font-medium">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#4B533E]">
                <span>Discount</span>
                <span className="tabular-nums">-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C4F45]">
              <span>Express Shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatCurrency(shippingFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#DED5C9] flex justify-between text-base font-semibold text-[#2B211B]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] transition-colors cursor-pointer"
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
