
export type Language = 'fr' | 'ar' | 'en';

export type View = 'WELCOME' | 'LOGIN' | 'SIGNUP' | 'OTP_VERIFICATION' | 'PASSWORD_RESET' | 'EMAIL_VERIFICATION' | 'EMAIL_VERIFIED' | 'PERMISSIONS' | 'HOME' | 'CATEGORY' | 'STORE' | 'CHECKOUT' | 'PAYMENT' | 'CONFIRMATION' | 'FAVORITES' | 'SETTINGS' | 'PROFILE_EDIT' | 'TRACKING' | 'HISTORY' | 'HELP' | 'PRODUCT_ORDER' | 'PRIVACY' | 'NOTIFICATIONS' | 'ALL_STORES';

export enum CategoryID {
  FOOD = 'food',
  PHARMACIE = 'pharmacie',
  BOULANGERIE = 'boulangerie',
  PRESSING = 'pressing',
  LEGUMES = 'legumes',
  MARKET = 'market',
  EXPRESS = 'express'
}

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  description?: string;
  storeId?: string;
  storeName?: string;
  category?: CategoryID;
  productImages?: string[];
}

export interface Store {
  id: string;
  name: string;
  category: CategoryID;
  type: 'products' | 'menu-image' | 'text-only' | 'prescription';
  image: string;
  products?: Product[];
  menuImage?: string;
  rating?: number;
  deliveryTimeMin?: number;
  deliveryFee?: number;
  sub_category?: string;
  isOpen?: boolean;
  isFeatured?: boolean;
  hasProducts?: boolean;
  is_deleted?: boolean;
  is_new?: boolean;
}

export interface CartItem {
  product?: Product;
  quantity: number;
  note?: string;
  image_base64?: string;
  storeId?: string;
  storeName?: string;
}

export type OrderStatus =
  | 'pending' | 'en_attente'
  | 'accepted' | 'verification' | 'en_verification'
  | 'preparing' | 'treatment' | 'traitement' | 'en_traitement'
  | 'delivering' | 'course' | 'en_course' | 'progress' | 'progression' | 'en_progression'
  | 'delivered' | 'livree'
  | 'refused' | 'refusee'
  | 'unavailable' | 'indisponible';

export interface Order {
  id: string;
  userId?: string;
  storeId?: string; // Kept for backward compatibility if it's a single-store order
  customerName: string;
  phone: string;
  location: { lat: number; lng: number } | null;
  items: CartItem[];
  textOrder?: string;
  prescriptionImage?: string;
  paymentReceiptImage?: string;
  total: number;
  status: OrderStatus;
  paymentMethod: 'cash' | 'transfer';
  rib?: string;
  timestamp: number;
  storeRating?: number;
  driverRating?: number;
  delivery_rating?: number;
  category: string;
  storeName?: string;
  delivery_note?: string;
  deliveryFee?: number;
}

export interface UserProfile {
  id?: string;
  fullName: string;
  email?: string;
  phone?: string;
  isLoggedIn: boolean;
  language?: Language;
}

export type NotificationType = 'order_update' | 'delivery_alert' | 'promotion' | 'new_product' | 'chat_message' | 'system';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: any;
  read: boolean;
  created_at: string;
  expires_at?: string;
}

export interface NotificationPreferences {
  user_id: string;
  order_updates: boolean;
  delivery_alerts: boolean;
  promotions: boolean;
  new_products: boolean;
  chat_messages: boolean;
  email_notifications: boolean;
  updated_at: string;
}
