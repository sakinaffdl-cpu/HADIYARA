import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LogOut, Package, Shield, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { formatCurrency, formatDate } from '../lib/formatters';
import type { Order } from '../types/ecommerce';

export function AccountPage() {
  const {
    user,
    userProfile,
    isAdmin,
    wishlistIds,
    signInWithGoogle,
    signOutUser,
    updateUserProfile,
    authError,
  } = useAuth();
  const { publishedProducts } = useStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
    }
  }, [userProfile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    const q = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Order), id: d.id }))
          .sort((a, b) => {
            const ta = a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (a.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            const tb = b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (b.createdAt as { toMillis: () => number }).toMillis()
              : 0;
            return tb - ta;
          });
        setOrders(list);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );
    return () => unsub();
  }, [user]);

  const wishlistedProducts = publishedProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      await updateUserProfile({ displayName, phone });
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        orderStatus: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <User className="w-11 h-11 stroke-[1.2] text-[#8C7E70] mx-auto mb-5" />
        <p className="text-xs tracking-[0.2em] uppercase text-[#5D6351] mb-2">
          Client Account
        </p>
        <h1 className="font-serif text-4xl text-[#2B211B] mb-3">
          Welcome to Maison Solène
        </h1>
        <p className="text-sm text-[#5C4F45] mb-8 leading-relaxed">
          Sign in with Google to view your handbag orders, track shipments, and sync your saved wishlist across devices.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="px-8 py-3.5 bg-[#2B211B] text-[#FAF8F5] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#3F3129] cursor-pointer"
        >
          Sign In with Google
        </button>
        {authError && (
          <p className="mt-4 text-xs text-[#8E3B2E]">{authError}</p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      {/* Header */}
      <div className="pb-6 border-b border-[#E4DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#5D6351] mb-2">
            Client Profile
          </p>
          <h1 className="font-serif text-4xl text-[#2B211B]">
            {userProfile?.displayName || user.displayName}
          </h1>
          <p className="text-sm text-[#7D7065] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="px-5 py-2.5 bg-[#5D6351] text-[#FAF8F5] text-xs font-medium tracking-widest uppercase inline-flex items-center gap-2 hover:bg-[#4B5141]"
            >
              <Shield className="w-3.5 h-3.5" />
              Atelier Admin
            </Link>
          )}
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="px-5 py-2.5 border border-[#DED5C9] text-[#2B211B] text-xs font-medium tracking-widest uppercase inline-flex items-center gap-2 hover:bg-[#F3EFE8] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Profile & Orders Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-4 border border-[#E4DDD3] bg-[#F3EFE8] p-6 space-y-4"
        >
          <h2 className="font-serif text-2xl text-[#2B211B] pb-3 border-b border-[#DED5C9]">
            Contact Details
          </h2>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full border border-[#DED5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1.5">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-[#DED5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2B211B]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          {savedBanner && (
            <p className="text-xs text-[#4B533E]">Profile details updated.</p>
          )}
        </form>

        {/* Order History */}
        <div className="lg:col-span-8 space-y-5">
          <h2 className="font-serif text-2xl text-[#2B211B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#5D6351]" />
            Your Orders
          </h2>

          {ordersLoading ? (
            <p className="text-sm text-[#7D7065]">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="border border-[#E4DDD3] bg-[#F3EFE8] p-8 text-center">
              <p className="text-sm text-[#5C4F45] mb-4">
                You have not placed any orders yet.
              </p>
              <Link
                to="/shop"
                className="inline-block px-6 py-2.5 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest"
              >
                Explore Handbags
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-[#E4DDD3] bg-[#FAF8F5] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFEAE2]">
                    <div>
                      <p className="font-mono text-sm font-medium text-[#2B211B]">
                        #{order.orderNumber}
                      </p>
                      <p className="text-xs text-[#7D7065]">
                        {formatDate(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium uppercase tracking-wider text-[#5D6351]">
                        {order.orderStatus}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[#2B211B]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}-${item.variationId}`}
                        className="flex items-center justify-between text-sm text-[#4A3E36]"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full border border-[#CFC5B8]"
                            style={{ backgroundColor: item.colorCode }}
                          />
                          {item.productName} ({item.colorName}) × {item.quantity}
                        </span>
                        <span className="tabular-nums">
                          {formatCurrency(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <Link
                      to={`/order-confirmation/${order.id}`}
                      className="text-xs uppercase tracking-wider text-[#2B211B] border-b border-[#2B211B]"
                    >
                      View Receipt
                    </Link>
                    {(order.orderStatus === 'Pending' ||
                      order.orderStatus === 'Confirmed') && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order.id)}
                        className="text-xs text-[#8E3B2E] hover:underline cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Wishlist */}
      <section className="pt-8 border-t border-[#E4DDD3]">
        <h2 className="font-serif text-3xl text-[#2B211B] mb-6">
          Saved Wishlist ({wishlistedProducts.length})
        </h2>
        {wishlistedProducts.length === 0 ? (
          <p className="text-sm text-[#7D7065]">
            Tap the heart icon on any handbag to keep it in your personal shortlist.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {wishlistedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
