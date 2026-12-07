import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from '../data/seedCatalog';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { getVariationEffectivePrice } from '../lib/formatters';
import type {
  CartItem,
  Category,
  Coupon,
  Product,
  ProductVariation,
  StoreSettings,
} from '../types/ecommerce';
import { useAuth } from './AuthContext';

const LOCAL_CART_KEY = 'ms_cart_v1';
const LOCAL_COUPON_KEY = 'ms_coupon_v1';

interface StoreContextValue {
  products: Product[];
  publishedProducts: Product[];
  categories: Category[];
  settings: StoreSettings;
  catalogLoading: boolean;
  isSeededInDb: boolean;
  cart: CartItem[];
  appliedCoupon: Coupon | null;
  couponError: string | null;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  cartCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (product: Product, variation: ProductVariation, quantity?: number) => void;
  updateCartQuantity: (productId: string, variationId: string, quantity: number) => void;
  removeFromCart: (productId: string, variationId: string) => void;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  seedFirestoreCatalog: (force?: boolean) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, authReady } = useAuth();

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [isSeededInDb, setIsSeededInDb] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_COUPON_KEY);
      return raw ? (JSON.parse(raw) as Coupon) : null;
    } catch {
      return null;
    }
  });
  const [couponError, setCouponError] = useState<string | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const seededRef = useRef(false);

  // Subscribe to Products
  useEffect(() => {
    if (!authReady) return;
    const productsQuery = isAdmin
      ? query(collection(db, 'products'))
      : query(collection(db, 'products'), where('isPublished', '==', true));

    const unsub = onSnapshot(
      productsQuery,
      (snap) => {
        const items = snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));
        setDbProducts(items);
        setIsSeededInDb(items.length > 0);
        setCatalogLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );

    return () => unsub();
  }, [authReady, isAdmin]);

  // Subscribe to Categories
  useEffect(() => {
    if (!authReady) return;
    const catQuery = isAdmin
      ? query(collection(db, 'categories'))
      : query(collection(db, 'categories'), where('isActive', '==', true));

    const unsub = onSnapshot(
      catQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ ...(d.data() as Category), id: d.id }))
          .sort((a, b) => a.displayOrder - b.displayOrder);
        setDbCategories(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      }
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  // Subscribe to Storefront Settings
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'storefront'),
      (snap) => {
        if (snap.exists()) {
          setDbSettings(snap.data() as StoreSettings);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/storefront');
      }
    );
    return () => unsub();
  }, []);

  const seedFirestoreCatalog = useCallback(async (force = false) => {
    if (!isAdmin) return;
    try {
      if (!force) {
        const existingSnap = await getDocs(collection(db, 'products'));
        if (!existingSnap.empty) {
          return;
        }
      }

      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of SEED_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const coupon of SEED_COUPONS) {
        batch.set(doc(db, 'coupons', coupon.id), {
          ...coupon,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'settings', 'storefront'), {
        ...SEED_SETTINGS,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedCatalog');
    }
  }, [isAdmin]);

  // Automatically seed Firestore on first Admin login when empty
  useEffect(() => {
    if (isAdmin && !catalogLoading && !isSeededInDb && !seededRef.current) {
      seededRef.current = true;
      void seedFirestoreCatalog(false);
    }
  }, [isAdmin, catalogLoading, isSeededInDb, seedFirestoreCatalog]);

  // Sync cart with Firestore /carts/{uid} when signed in
  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const cartRef = doc(db, 'carts', user.uid);
    getDoc(cartRef)
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as { items?: CartItem[] };
          if (Array.isArray(data.items) && data.items.length > 0 && cart.length === 0) {
            setCart(data.items);
          }
        }
      })
      .catch(() => {
        // ignore initial read failure
      });
  }, [user]);

  const persistCart = useCallback(
    async (nextCart: CartItem[], couponCode: string | null) => {
      try {
        localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextCart));
      } catch {
        // ignore quota
      }
      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'carts', user.uid), {
            userId: user.uid,
            items: nextCart.slice(0, 50),
            couponCode: couponCode || null,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          console.warn('Could not sync cart to Firestore:', error);
        }
      }
    },
    [user]
  );

  const products: Product[] = useMemo(() => {
    if (dbProducts.length > 0) return dbProducts;
    return SEED_PRODUCTS;
  }, [dbProducts]);

  const publishedProducts: Product[] = useMemo(
    () => products.filter((p) => p.isPublished),
    [products]
  );

  const categories: Category[] = useMemo(() => {
    if (dbCategories.length > 0) return dbCategories;
    return SEED_CATEGORIES;
  }, [dbCategories]);

  const settings: StoreSettings = useMemo(
    () => dbSettings || SEED_SETTINGS,
    [dbSettings]
  );

  const addToCart = useCallback(
    (product: Product, variation: ProductVariation, quantity = 1) => {
      const pricing = getVariationEffectivePrice(product, variation);
      const imageUrl = variation.images?.[0] || product.variations?.[0]?.images?.[0] || '';
      const qtyToAdd = Math.max(1, Math.min(quantity, variation.stock || 1));

      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.variationId === variation.variationId
        );
        let next: CartItem[];
        if (idx >= 0) {
          next = prev.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  quantity: Math.min(item.quantity + qtyToAdd, variation.stock || item.quantity + qtyToAdd),
                  price: pricing.active,
                  imageUrl,
                }
              : item
          );
        } else {
          next = [
            ...prev,
            {
              productId: product.id,
              productName: product.name,
              slug: product.slug,
              variationId: variation.variationId,
              colorName: variation.colorName,
              colorCode: variation.colorCode,
              imageUrl,
              price: pricing.active,
              quantity: qtyToAdd,
            },
          ];
        }
        void persistCart(next, appliedCoupon?.code || null);
        return next;
      });
      setIsCartOpen(true);
    },
    [appliedCoupon, persistCart]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variationId: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter(
                (item) => !(item.productId === productId && item.variationId === variationId)
              )
            : prev.map((item) =>
                item.productId === productId && item.variationId === variationId
                  ? { ...item, quantity }
                  : item
              );
        void persistCart(next, appliedCoupon?.code || null);
        return next;
      });
    },
    [appliedCoupon, persistCart]
  );

  const removeFromCart = useCallback(
    (productId: string, variationId: string) => {
      setCart((prev) => {
        const next = prev.filter(
          (item) => !(item.productId === productId && item.variationId === variationId)
        );
        void persistCart(next, appliedCoupon?.code || null);
        return next;
      });
    },
    [appliedCoupon, persistCart]
  );

  const clearCart = useCallback(async () => {
    setCart([]);
    setAppliedCoupon(null);
    setCouponError(null);
    try {
      localStorage.removeItem(LOCAL_CART_KEY);
      localStorage.removeItem(LOCAL_COUPON_KEY);
    } catch {
      // ignore
    }
    if (user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'carts', user.uid), {
          userId: user.uid,
          items: [],
          couponCode: null,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not clear remote cart:', error);
      }
    }
  }, [user]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    if (subtotal < appliedCoupon.minOrderAmount) return 0;
    let discount =
      appliedCoupon.discountType === 'percentage'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    if (appliedCoupon.maxDiscount && appliedCoupon.maxDiscount > 0) {
      discount = Math.min(discount, appliedCoupon.maxDiscount);
    }
    return Math.min(discount, subtotal);
  }, [appliedCoupon, subtotal]);

  const shippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    const afterDiscount = subtotal - discountAmount;
    return afterDiscount >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
  }, [cart.length, subtotal, discountAmount, settings]);

  const totalAmount = useMemo(
    () => Math.max(0, subtotal - discountAmount + shippingFee),
    [subtotal, discountAmount, shippingFee]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const applyCoupon = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const code = rawCode.trim().toUpperCase();
      setCouponError(null);
      if (!code) {
        setCouponError('Please enter a promotional code.');
        return false;
      }

      try {
        let coupon: Coupon | null = null;
        try {
          const snap = await getDoc(doc(db, 'coupons', code));
          if (snap.exists()) {
            coupon = { ...(snap.data() as Coupon), id: snap.id };
          }
        } catch {
          // If Firestore is not yet seeded, check fallback seed coupons
          if (!isSeededInDb) {
            coupon = SEED_COUPONS.find((c) => c.code === code) || null;
          }
        }

        if (!coupon && !isSeededInDb) {
          coupon = SEED_COUPONS.find((c) => c.code === code) || null;
        }

        if (!coupon || !coupon.isActive) {
          setCouponError('This promotional code is invalid or expired.');
          return false;
        }

        if (subtotal < coupon.minOrderAmount) {
          setCouponError(
            `Minimum bag subtotal of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${coupon.code}.`
          );
          return false;
        }

        setAppliedCoupon(coupon);
        try {
          localStorage.setItem(LOCAL_COUPON_KEY, JSON.stringify(coupon));
        } catch {
          // ignore
        }
        return true;
      } catch (error) {
        setCouponError('Unable to verify coupon right now.');
        return false;
      }
    },
    [isSeededInDb, subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponError(null);
    try {
      localStorage.removeItem(LOCAL_COUPON_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <StoreContext.Provider
      value={{
        products,
        publishedProducts,
        categories,
        settings,
        catalogLoading,
        isSeededInDb,
        cart,
        appliedCoupon,
        couponError,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        cartCount,
        isCartOpen,
        setIsCartOpen,
        isSearchOpen,
        setIsSearchOpen,
        quickViewProduct,
        setQuickViewProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        seedFirestoreCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
