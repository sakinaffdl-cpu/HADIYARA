import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { formatCurrency } from '../lib/formatters';
import { LuxuryImage } from './LuxuryImage';

export function CartDrawer() {
  const navigate = useNavigate();
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    settings,
  } = useStore();

  if (!isCartOpen) return null;

  const remainingForFreeShipping = Math.max(0, settings.freeShippingThreshold - (subtotal - discountAmount));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#2B211B]/45 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        aria-label="Shopping Bag"
        className="relative w-full max-w-md bg-[#FAF8F5] h-full flex flex-col border-l border-[#E4DDD3] z-10 shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E4DDD3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 stroke-[1.5] text-[#2B211B]" />
            <h2 className="font-serif text-2xl font-medium text-[#2B211B]">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F3EFE8] border-b border-[#E4DDD3] text-xs text-[#5C4F45]">
            {remainingForFreeShipping > 0 ? (
              <span>
                Add <strong className="text-[#2B211B] tabular-nums">{formatCurrency(remainingForFreeShipping)}</strong> more for complimentary express delivery.
              </span>
            ) : (
              <span className="text-[#4B533E] font-medium">
                You have unlocked complimentary express delivery.
              </span>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 stroke-[1.2] text-[#8C7E70] mb-4" />
              <h3 className="font-serif text-2xl text-[#2B211B] mb-2">Your bag is empty</h3>
              <p className="text-sm text-[#7D7065] mb-6 max-w-xs">
                Explore our handcrafted Italian leather totes, crescent shoulder bags, and evening clutches.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase hover:bg-[#3F3129] cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.variationId}`}
                className="flex gap-4 pb-5 border-b border-[#EFEAE2] last:border-none"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setIsCartOpen(false)}
                  className="w-24 h-20 bg-[#F3EFE8] shrink-0 overflow-hidden border border-[#E4DDD3]"
                >
                  <LuxuryImage
                    src={item.imageUrl}
                    alt={`${item.productName} in ${item.colorName}`}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="font-serif text-lg text-[#2B211B] hover:text-[#5D6351] leading-tight truncate"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variationId)}
                      aria-label={`Remove ${item.productName}`}
                      className="p-1 text-[#8C7E70] hover:text-[#8E3B2E] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-xs text-[#5C4F45]">
                    <span
                      className="w-3 h-3 rounded-full border border-[#CFC5B8]"
                      style={{ backgroundColor: item.colorCode }}
                    />
                    <span>{item.colorName}</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center border border-[#D8CFC3]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variationId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#2B211B] hover:bg-[#F3EFE8] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variationId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#2B211B] hover:bg-[#F3EFE8] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#2B211B] tabular-nums">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="p-6 bg-[#F3EFE8] border-t border-[#E4DDD3] space-y-3">
            <div className="flex justify-between text-sm text-[#5C4F45]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#2B211B] font-medium">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm text-[#4B533E]">
                <span>Coupon Discount</span>
                <span className="tabular-nums">-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-[#5C4F45]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatCurrency(shippingFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#DED5C9] flex justify-between text-base font-semibold text-[#2B211B]">
              <span>Estimated Total</span>
              <span className="tabular-nums">{formatCurrency(totalAmount)}</span>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 border border-[#2B211B] text-[#2B211B] text-xs font-medium tracking-widest uppercase hover:bg-[#EAE3D8] transition-colors cursor-pointer"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase hover:bg-[#3F3129] transition-colors cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
