import React, { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { LuxuryImage } from '../../components/LuxuryImage';
import { db } from '../../lib/firebase';
import { handleFirestoreError, OperationType } from '../../lib/firestoreError';
import { formatCurrency, formatDate, slugify } from '../../lib/formatters';
import type {
  Category,
  Coupon,
  Order,
  StoreSettings,
  UserProfile,
} from '../../types/ecommerce';

export function AdminCategoriesPanel({ categories }: { categories: Category[] }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/bag_tote_espresso_1795428521859.jpg');
  const [displayOrder, setDisplayOrder] = useState('7');
  const [saving, setSaving] = useState(false);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const slug = slugify(name);
    const id = `cat-${slug}`;
    try {
      await setDoc(doc(db, 'categories', id), {
        id,
        name: name.trim().slice(0, 80),
        slug,
        description: description.trim().slice(0, 400),
        imageUrl: imageUrl.trim(),
        displayOrder: Number(displayOrder) || categories.length + 1,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setName('');
      setDescription('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleCategoryActive = async (cat: Category) => {
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        isActive: !cat.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `categories/${cat.id}`);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await deleteDoc(doc(db, 'categories', catId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${catId}`);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl text-[#2B211B]">Category Management</h2>

      <form
        onSubmit={handleCreateCategory}
        className="border border-[#E4DDD3] bg-[#F3EFE8] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Category Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Evening Minis"
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Image URL *
          </label>
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Order
          </label>
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-10 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="border border-[#E4DDD3] bg-white p-4 flex items-center gap-4"
          >
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#E4DDD3] shrink-0">
              <LuxuryImage
                src={cat.imageUrl}
                alt={cat.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-serif text-lg text-[#2B211B] truncate">{cat.name}</p>
              <p className="text-xs text-[#7D7065] font-mono">/{cat.slug}</p>
              <div className="mt-2 flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => void toggleCategoryActive(cat)}
                  className="underline text-[#5D6351] cursor-pointer"
                >
                  {cat.isActive ? 'Active' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteCategory(cat.id)}
                  className="text-[#8E3B2E] hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCouponsPanel({ coupons }: { coupons: Coupon[] }) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('15000');
  const [maxDiscount, setMaxDiscount] = useState('5000');

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanedCode.length < 2) return;
    try {
      await setDoc(doc(db, 'coupons', cleanedCode), {
        id: cleanedCode,
        code: cleanedCode,
        discountType,
        discountValue: Number(discountValue) || 10,
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscount: maxDiscount.trim() ? Number(maxDiscount) : null,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCode('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `coupons/${cleanedCode}`);
    }
  };

  const toggleCoupon = async (coupon: Coupon) => {
    try {
      await updateDoc(doc(db, 'coupons', coupon.id), {
        isActive: !coupon.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `coupons/${coupon.id}`);
    }
  };

  const deleteCoupon = async (couponId: string) => {
    try {
      await deleteDoc(doc(db, 'coupons', couponId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl text-[#2B211B]">Coupon Management</h2>

      <form
        onSubmit={handleCreateCoupon}
        className="border border-[#E4DDD3] bg-[#F3EFE8] p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
      >
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Code *
          </label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="LUXE15"
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm font-mono uppercase"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Type
          </label>
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as 'percentage' | 'fixed')
            }
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Value *
          </label>
          <input
            type="number"
            required
            min="1"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
            Min Order (₹)
          </label>
          <input
            type="number"
            min="0"
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(e.target.value)}
            className="w-full border border-[#DED5C9] bg-white px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="h-10 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest cursor-pointer"
        >
          Create Coupon
        </button>
      </form>

      <div className="border border-[#E4DDD3] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F3EFE8] border-b border-[#E4DDD3] text-xs uppercase tracking-wider text-[#5C4F45]">
            <tr>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Min Spend</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE2]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono font-medium">{c.code}</td>
                <td className="py-3 px-4 tabular-nums">
                  {c.discountType === 'percentage'
                    ? `${c.discountValue}%`
                    : formatCurrency(c.discountValue)}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {formatCurrency(c.minOrderAmount)}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => void toggleCoupon(c)}
                    className={`text-xs underline cursor-pointer ${
                      c.isActive ? 'text-[#4B533E]' : 'text-[#8C7E70]'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => void deleteCoupon(c.id)}
                    aria-label={`Delete coupon ${c.code}`}
                    className="p-1.5 text-[#8E3B2E] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  orders,
}: {
  customers: UserProfile[];
  orders: Order[];
}) {
  return (
    <div className="space-y-6">
      <h2 className="font-serif text-3xl text-[#2B211B]">Customer Directory</h2>
      <div className="border border-[#E4DDD3] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F3EFE8] border-b border-[#E4DDD3] text-xs uppercase tracking-wider text-[#5C4F45]">
            <tr>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Orders</th>
              <th className="py-3 px-4">Lifetime Spend</th>
              <th className="py-3 px-4">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE2]">
            {customers.map((cust) => {
              const custOrders = orders.filter((o) => o.userId === cust.uid);
              const spend = custOrders.reduce((s, o) => s + o.totalAmount, 0);
              return (
                <tr key={cust.uid}>
                  <td className="py-3 px-4 font-medium text-[#2B211B]">
                    {cust.displayName}
                  </td>
                  <td className="py-3 px-4 text-[#5C4F45]">{cust.email}</td>
                  <td className="py-3 px-4 capitalize text-xs">{cust.role}</td>
                  <td className="py-3 px-4 tabular-nums">{custOrders.length}</td>
                  <td className="py-3 px-4 tabular-nums font-medium">
                    {formatCurrency(spend)}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#7D7065]">
                    {formatDate(cust.createdAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  settings,
  onReseed,
}: {
  settings: StoreSettings;
  onReseed: () => Promise<void>;
}) {
  const [form, setForm] = useState<StoreSettings>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await setDoc(doc(db, 'settings', 'storefront'), {
        brandName: form.brandName.trim().slice(0, 80),
        announcementText: form.announcementText.trim().slice(0, 200),
        heroHeadline: form.heroHeadline.trim().slice(0, 140),
        heroSubheadline: form.heroSubheadline.trim().slice(0, 400),
        heroImageUrl: form.heroImageUrl.trim(),
        promoHeadline: form.promoHeadline.trim().slice(0, 140),
        promoSubheadline: form.promoSubheadline.trim().slice(0, 400),
        promoImageUrl: form.promoImageUrl.trim(),
        storyHeadline: form.storyHeadline.trim().slice(0, 140),
        storyText: form.storyText.trim().slice(0, 1200),
        storyImageUrl: form.storyImageUrl.trim(),
        freeShippingThreshold: Number(form.freeShippingThreshold) || 0,
        standardShippingFee: Number(form.standardShippingFee) || 0,
        supportEmail: form.supportEmail.trim(),
        supportPhone: (form.supportPhone || '').trim(),
        atelierAddress: (form.atelierAddress || '').trim(),
        updatedAt: serverTimestamp(),
      });
      setSaved(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/storefront');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-3xl text-[#2B211B]">
          Storefront Banners & Settings
        </h2>
        <button
          type="button"
          onClick={() => void onReseed()}
          className="px-4 py-2 border border-[#2B211B] text-xs uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#F3EFE8] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Restore Sample Catalog
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="border border-[#E4DDD3] bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Announcement Bar Text
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) =>
                setForm({ ...form, announcementText: e.target.value })
              }
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={form.heroHeadline}
              onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Hero Image URL
            </label>
            <input
              type="text"
              value={form.heroImageUrl}
              onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={form.heroSubheadline}
              onChange={(e) =>
                setForm({ ...form, heroSubheadline: e.target.value })
              }
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Promotional Banner Headline
            </label>
            <input
              type="text"
              value={form.promoHeadline}
              onChange={(e) => setForm({ ...form, promoHeadline: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Promotional Banner Image URL
            </label>
            <input
              type="text"
              value={form.promoImageUrl}
              onChange={(e) => setForm({ ...form, promoImageUrl: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              value={form.freeShippingThreshold}
              onChange={(e) =>
                setForm({ ...form, freeShippingThreshold: Number(e.target.value) })
              }
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Standard Shipping Fee (₹)
            </label>
            <input
              type="number"
              value={form.standardShippingFee}
              onChange={(e) =>
                setForm({ ...form, standardShippingFee: Number(e.target.value) })
              }
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Support Email
            </label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C4F45] mb-1">
              Support Phone
            </label>
            <input
              type="text"
              value={form.supportPhone || ''}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full border border-[#DED5C9] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 bg-[#2B211B] text-[#FAF8F5] text-xs uppercase tracking-widest cursor-pointer"
          >
            {saving ? 'Saving...' : 'Publish Settings'}
          </button>
          {saved && (
            <span className="text-xs text-[#4B533E]">
              Storefront settings updated live.
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
