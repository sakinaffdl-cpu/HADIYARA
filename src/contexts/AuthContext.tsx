import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import type { ShippingAddress, UserProfile } from '../types/ecommerce';

const PRIMARY_ADMIN_EMAIL = 'kankroliwalasakina836@gmail.com';
const LOCAL_WISHLIST_KEY = 'ms_wishlist_v1';

interface AuthContextValue {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  wishlistIds: string[];
  authError: string | null;
  signInWithGoogle: () => Promise<FirebaseUser | null>;
  signOutUser: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  updateUserProfile: (updates: {
    displayName?: string;
    phone?: string;
    defaultAddress?: ShippingAddress;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdminDoc(false);
        setAuthReady(true);
        return;
      }

      try {
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        const adminSnap = await getDoc(adminRef);
        setIsAdminDoc(adminSnap.exists());
      } catch {
        setIsAdminDoc(false);
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const existing = await getDoc(userRef);
        const isPrimaryAdmin =
          firebaseUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL &&
          firebaseUser.emailVerified;

        if (!existing.exists() && firebaseUser.emailVerified) {
          const mergedWishlist = Array.from(new Set(guestWishlist)).slice(0, 100);
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: (firebaseUser.displayName || 'Valued Client').slice(0, 120),
            role: isPrimaryAdmin ? 'admin' : 'customer',
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            wishlist: mergedWishlist,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        console.warn('Could not sync user profile on login:', error);
      }

      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const path = `users/${user.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return () => unsub();
  }, [user]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL || isAdminDoc;
  }, [user, isAdminDoc]);

  const wishlistIds = useMemo(() => {
    if (user && userProfile?.wishlist) {
      return userProfile.wishlist;
    }
    return guestWishlist;
  }, [user, userProfile, guestWishlist]);

  const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      return null;
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const toggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    const updated = exists
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId].slice(0, 100);

    if (user && userProfile) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          wishlist: updated,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      setGuestWishlist(updated);
      try {
        localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota
      }
    }
  };

  const updateUserProfile = async (updates: {
    displayName?: string;
    phone?: string;
    defaultAddress?: ShippingAddress;
  }) => {
    if (!user) throw new Error('You must be signed in to update your profile.');
    const path = `users/${user.uid}`;
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
      payload.displayName = updates.displayName.trim().slice(0, 120);
    }
    if (typeof updates.phone === 'string') {
      payload.phone = updates.phone.trim().slice(0, 30);
    }
    if (updates.defaultAddress) {
      payload.defaultAddress = updates.defaultAddress;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        authReady,
        isAdmin,
        wishlistIds,
        authError,
        signInWithGoogle,
        signOutUser,
        toggleWishlist,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
