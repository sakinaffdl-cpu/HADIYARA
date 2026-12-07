import type { Timestamp } from 'firebase/firestore';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'RAZORPAY';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface ProductVariation {
  variationId: string;
  colorName: string;
  colorCode: string;
  images: string[];
  stock: number;
  price?: number | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  discountPrice?: number | null;
  material: string;
  dimensions: string;
  careInstructions?: string;
  isBestseller: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isPublished: boolean;
  variations: ProductVariation[];
  totalStock: number;
  popularityScore: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface CartItem {
  productId: string;
  productName: string;
  slug: string;
  variationId: string;
  colorName: string;
  colorCode: string;
  imageUrl: string;
  price: number;
  quantity: number;
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variationId: string;
  colorName: string;
  colorCode: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string | null;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  orderStatus: OrderStatus;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface StoreSettings {
  brandName: string;
  announcementText: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImageUrl: string;
  promoHeadline: string;
  promoSubheadline: string;
  promoImageUrl: string;
  storyHeadline: string;
  storyText: string;
  storyImageUrl: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  supportEmail: string;
  supportPhone?: string;
  atelierAddress?: string;
  updatedAt?: Timestamp | Date | string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: 'customer' | 'admin';
  photoURL?: string;
  defaultAddress?: ShippingAddress;
  wishlist?: string[];
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt?: Timestamp | Date | string;
}
