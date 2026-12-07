import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  doc,
  runTransaction,
  serverTimestamp,
  type DocumentReference,
} from 'firebase/firestore';
import { AlertCircle, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { db } from '../lib/firebase';
import { formatCurrency } from '../lib/formatters';
import type { OrderItem, PaymentMethod, Product } from '../types/ecommerce';

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, handler: (resp: unknown) => void) => void;
  };
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, userProfile, signInWithGoogle, updateUserProfile } = useAuth();
  const {
    cart,
    appliedCoupon,
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    clearCart,
    settings,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const [razorpayConfig, setRazorpayConfig] = useState<{
    loaded: boolean;
    configured: boolean;
    keyId: string | null;
  }>({ loaded: false, configured: false, keyId: null });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Idempotency token per checkout session to prevent duplicate orders
  const checkoutAttemptId = useMemo(
    () => `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    []
  );

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || userProfile?.displayName || user.displayName || '');
      setEmail((prev) => prev || userProfile?.email || user.email || '');
      setPhone((prev) => prev || userProfile?.phone || '');
      if (userProfile?.defaultAddress) {
        setLine1((prev) => prev || userProfile.defaultAddress?.line1 || '');
        setLine2((prev) => prev || userProfile.defaultAddress?.line2 || '');
        setCity((prev) => prev || userProfile.defaultAddress?.city || '');
        setStateName((prev) => prev || userProfile.defaultAddress?.state || '');
        setPinCode((prev) => prev || userProfile.defaultAddress?.pinCode || '');
        setCountry((prev) => prev || userProfile.defaultAddress?.country || 'India');
      }
    }
  }, [user, userProfile]);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((res) => res.json())
      .then((data: { razorpayConfigured?: boolean; keyId?: string | null }) => {
        setRazorpayConfig({
          loaded: true,
          configured: Boolean(data.razorpayConfigured && data.keyId),
          keyId: data.keyId || null,
        });
      })
      .catch(() => {
        setRazorpayConfig({ loaded: true, configured: false, keyId: null });
      });
  }, []);

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#2B211B] mb-3">
          No items in your bag
        </h1>
        <p className="text-sm text-[#7D7065] mb-8">
          Select a handbag from our collection before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="px-7 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const validateForm = (): string | null => {
    if (customerName.trim().length < 2) return 'Please enter your full name.';
    if (!email.trim().includes('@')) return 'Please enter a valid email address.';
    if (phone.replace(/\D/g, '').length < 8) return 'Please enter a valid mobile number.';
    if (line1.trim().length < 4) return 'Please enter your complete street address.';
    if (city.trim().length < 2) return 'Please enter your city.';
    if (stateName.trim().length < 2) return 'Please enter your state.';
    if (pinCode.trim().length < 4) return 'Please enter a valid PIN / postal code.';
    return null;
  };

  const commitOrderToFirestore = async (paymentDetails: {
    method: PaymentMethod;
    paymentStatus: 'pending' | 'paid';
    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;
  }) => {
    if (!user) throw new Error('Please sign in first.');

    const orderId = checkoutAttemptId;
    const orderNumber = `MS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderItems: OrderItem[] = cart.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      variationId: item.variationId,
      colorName: item.colorName,
      colorCode: item.colorCode,
      imageUrl: item.imageUrl,
      unitPrice: item.price,
      quantity: item.quantity,
      lineTotal: item.price * item.quantity,
    }));

    const shippingAddress = {
      line1: line1.trim().slice(0, 200),
      line2: line2.trim().slice(0, 200),
      city: city.trim().slice(0, 80),
      state: stateName.trim().slice(0, 80),
      pinCode: pinCode.trim().slice(0, 20),
      country: country.trim().slice(0, 80) || 'India',
    };

    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const existingOrder = await tx.get(orderRef);
      if (existingOrder.exists()) {
        return; // Prevent duplicate order creation
      }

      // Group requested quantities by productId
      const groupedByProduct = new Map<string, typeof cart>();
      for (const item of cart) {
        const list = groupedByProduct.get(item.productId) || [];
        list.push(item);
        groupedByProduct.set(item.productId, list);
      }

      const productUpdates: {
        ref: DocumentReference;
        nextVariations: Product['variations'];
        nextTotalStock: number;
        nextPopularity: number;
      }[] = [];

      for (const [productId, requestedItems] of groupedByProduct.entries()) {
        const productRef = doc(db, 'products', productId);
        const productSnap = await tx.get(productRef);
        if (!productSnap.exists()) {
          throw new Error(
            'Catalog is awaiting initial Admin publish in Firestore. Please sign in as Admin at /admin first to initialize live inventory.'
          );
        }

        const productData = productSnap.data() as Product;
        const nextVariations = productData.variations.map((v) => ({ ...v }));
        let addedPop = 0;

        for (const reqItem of requestedItems) {
          const target = nextVariations.find(
            (v) => v.variationId === reqItem.variationId
          );
          if (!target) {
            throw new Error(
              `Selected shade "${reqItem.colorName}" for ${reqItem.productName} is no longer available.`
            );
          }
          if (target.stock < reqItem.quantity) {
            throw new Error(
              `Insufficient stock for ${reqItem.productName} (${reqItem.colorName}). Only ${target.stock} remaining.`
            );
          }
          target.stock -= reqItem.quantity;
          addedPop += reqItem.quantity;
        }

        const nextTotalStock = nextVariations.reduce((sum, v) => sum + v.stock, 0);
        productUpdates.push({
          ref: productRef,
          nextVariations,
          nextTotalStock,
          nextPopularity: (productData.popularityScore || 0) + addedPop,
        });
      }

      for (const upd of productUpdates) {
        tx.update(upd.ref, {
          variations: upd.nextVariations,
          totalStock: upd.nextTotalStock,
          popularityScore: upd.nextPopularity,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(orderRef, {
        id: orderId,
        orderNumber,
        userId: user.uid,
        customerName: customerName.trim().slice(0, 120),
        email: email.trim().slice(0, 200),
        phone: phone.trim().slice(0, 30),
        shippingAddress,
        items: orderItems,
        subtotal,
        discountAmount,
        couponCode: appliedCoupon?.code || null,
        shippingFee,
        totalAmount,
        paymentMethod: paymentDetails.method,
        paymentStatus: paymentDetails.paymentStatus,
        razorpayOrderId: paymentDetails.razorpayOrderId,
        razorpayPaymentId: paymentDetails.razorpayPaymentId,
        orderStatus: paymentDetails.method === 'RAZORPAY' ? 'Confirmed' : 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    try {
      await updateUserProfile({
        phone: phone.trim(),
        defaultAddress: shippingAddress,
      });
    } catch {
      // Non-blocking profile convenience update
    }

    await clearCart();
    navigate(`/order-confirmation/${orderId}`);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user || !user.emailVerified) {
      setErrorMsg('Please sign in with Google below before completing your order.');
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (paymentMethod === 'COD') {
      setSubmitting(true);
      try {
        await commitOrderToFirestore({
          method: 'COD',
          paymentStatus: 'pending',
          razorpayOrderId: null,
          razorpayPaymentId: null,
        });
      } catch (error) {
        setErrorMsg(
          error instanceof Error ? error.message : 'Unable to place order. Please try again.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Razorpay Online Payment Flow
    if (!razorpayConfig.configured || !razorpayConfig.keyId) {
      setErrorMsg(
        'Razorpay test credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in server environment secrets. Please configure them or choose Cash on Delivery.'
      );
      return;
    }

    const RazorpayCtor = (window as RazorpayWindow).Razorpay;
    if (!RazorpayCtor) {
      setErrorMsg('Razorpay payment script is still loading. Please try again in a moment.');
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(totalAmount * 100), // paise
          currency: 'INR',
          receipt: checkoutAttemptId,
        }),
      });

      const rzpOrder = (await orderRes.json()) as { id?: string; amount?: number; currency?: string; error?: string };
      if (!orderRes.ok || !rzpOrder.id) {
        throw new Error(rzpOrder.error || 'Could not initiate Razorpay order.');
      }

      const rzp = new RazorpayCtor({
        key: razorpayConfig.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency || 'INR',
        name: settings.brandName,
        description: `Order ${checkoutAttemptId}`,
        order_id: rzpOrder.id,
        prefill: {
          name: customerName.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        theme: { color: '#2B211B' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean; error?: string };
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.error || 'Payment signature verification failed.');
            }

            await commitOrderToFirestore({
              method: 'RAZORPAY',
              paymentStatus: 'paid',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
            });
          } catch (verifyErr) {
            setErrorMsg(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment verification failed.'
            );
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      rzp.on('payment.failed', () => {
        setErrorMsg('Payment was declined or cancelled. No order was placed.');
        setSubmitting(false);
      });

      rzp.open();
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Unable to initiate Razorpay checkout.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="pb-6 border-b border-[#E4DDD3] flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
            Encrypted Checkout
          </p>
          <h1 className="font-serif text-4xl text-[#2B211B]">Delivery & Payment</h1>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#5C4F45]">
          <Lock className="w-3.5 h-3.5 text-[#5D6351]" />
          Protected Transaction
        </span>
      </div>

      {!user && (
        <div className="mt-8 bg-[#F3EFE8] border border-[#E4DDD3] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-[#2B211B] mb-1">
              Sign in to place your order
            </h2>
            <p className="text-sm text-[#5C4F45]">
              Signing in secures your order receipt, real-time tracking, and saved shipping address.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-6 py-3 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase hover:bg-[#3F3129] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-6 bg-[#FDF4F2] border border-[#D49A90] text-[#7D2E22] p-4 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Shipping & Payment Form */}
        <div className="lg:col-span-7 space-y-8">
          <section className="border border-[#E4DDD3] bg-[#FAF8F5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#2B211B] pb-3 border-b border-[#EFEAE2]">
              1. Client & Shipping Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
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

              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Street Address / House & Building *
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Apartment, Suite, or Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#2B211B]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full border border-[#DED5C9] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="border border-[#E4DDD3] bg-[#FAF8F5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#2B211B] pb-3 border-b border-[#EFEAE2]">
              2. Payment Method
            </h2>

            <div className="space-y-3">
              <label
                className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'COD'
                    ? 'border-[#2B211B] bg-[#F3EFE8]'
                    : 'border-[#DED5C9] bg-white hover:border-[#8C7E70]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-[#2B211B]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-medium text-sm text-[#2B211B]">
                    <Truck className="w-4 h-4 text-[#5D6351]" />
                    Cash on Delivery (COD)
                  </div>
                  <p className="text-xs text-[#7D7065] mt-1">
                    Pay in cash or UPI upon insured courier arrival at your doorstep.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-[#2B211B] bg-[#F3EFE8]'
                    : 'border-[#DED5C9] bg-white hover:border-[#8C7E70]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="RAZORPAY"
                  checked={paymentMethod === 'RAZORPAY'}
                  onChange={() => setPaymentMethod('RAZORPAY')}
                  className="mt-1 accent-[#2B211B]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium text-sm text-[#2B211B]">
                      <CreditCard className="w-4 h-4 text-[#5D6351]" />
                      Razorpay Online Payment (UPI, Cards, NetBanking)
                    </span>
                    {razorpayConfig.loaded && !razorpayConfig.configured && (
                      <span className="text-[11px] text-[#8E3B2E]">
                        Keys Required
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#7D7065] mt-1">
                    Verified server-side with Razorpay HMAC signature verification.
                  </p>
                  {paymentMethod === 'RAZORPAY' &&
                    razorpayConfig.loaded &&
                    !razorpayConfig.configured && (
                      <div className="mt-3 p-3 bg-[#FAF8F5] border border-[#DED5C9] text-xs text-[#5C4F45] leading-relaxed">
                        <strong>Configuration needed:</strong> Add{' '}
                        <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                        <code className="font-mono">RAZORPAY_KEY_SECRET</code> (Razorpay Test Mode keys) in your project environment secrets to accept online payments. Cash on Delivery is ready immediately.
                      </div>
                    )}
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-[#F3EFE8] border border-[#E4DDD3] p-6 sm:p-8 space-y-5 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl text-[#2B211B] pb-3 border-b border-[#DED5C9]">
            Order Summary
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variationId}`}
                className="flex items-center gap-3.5"
              >
                <div className="w-16 h-14 bg-white border border-[#E4DDD3] shrink-0 overflow-hidden">
                  <LuxuryImage
                    src={item.imageUrl}
                    alt={`${item.productName} in ${item.colorName}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-base text-[#2B211B] truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#7D7065]">
                    {item.colorName} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium text-[#2B211B] tabular-nums">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#DED5C9] text-sm">
            <div className="flex justify-between text-[#5C4F45]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#2B211B]">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#4B533E]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="tabular-nums">-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C4F45]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatCurrency(shippingFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#DED5C9] flex justify-between text-lg font-semibold text-[#2B211B]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !user}
            className="w-full py-4 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] transition-colors cursor-pointer disabled:bg-[#BFB5A8] disabled:cursor-not-allowed"
          >
            {submitting
              ? 'Processing Order...'
              : paymentMethod === 'RAZORPAY'
                ? `Pay ${formatCurrency(totalAmount)} via Razorpay`
                : `Confirm Cash on Delivery · ${formatCurrency(totalAmount)}`}
          </button>

          <p className="text-[11px] text-[#7D7065] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5D6351]" />
            Real-time inventory verification prior to order confirmation
          </p>
        </aside>
      </form>
    </div>
  );
}
