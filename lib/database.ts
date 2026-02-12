/**
 * Database helper functions for Veetaa Delivery
 * Handles mapping between camelCase (frontend) and snake_case (database)
 */

import { supabase } from './supabase';
import { UserProfile, Order, OrderStatus } from '../types';

/**
 * Fetch user profile by phone number
 */
export async function fetchProfileByPhone(phone: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    fullName: data.full_name,
    phone: data.phone,
    isLoggedIn: true,
    language: data.language || 'fr'
  };
}

/**
 * Fetch user profile by ID
 */
export async function fetchProfileById(id: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    fullName: data.full_name,
    phone: data.phone,
    isLoggedIn: true,
    language: data.language || 'fr'
  };
}

/**
 * Update user profile
 */
export async function updateProfile(
  userId: string | undefined,
  phone: string,
  updates: {
    fullName?: string;
    language?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const dbUpdates: any = {};
  if (updates.fullName) dbUpdates.full_name = updates.fullName;
  if (updates.language) dbUpdates.language = updates.language;
  dbUpdates.updated_at = new Date().toISOString();

  if (!userId) {
    return { success: false, error: 'Missing user ID' };
  }

  // Update by ID (profiles.id is tied to auth.users.id)
  const query = supabase.from('profiles').update(dbUpdates).eq('id', userId);

  const { error } = await query;

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Fetch favorites for a user
 */
export async function fetchFavorites(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('store_id')
    .eq('user_id', userId);

  if (error || !data) return [];

  return data.map(f => f.store_id);
}

/**
 * Add a favorite
 */
export async function addFavorite(userId: string, storeId: string): Promise<boolean> {
  const { error } = await supabase
    .from('favorites')
    .insert({ user_id: userId, store_id: storeId });

  return !error;
}

/**
 * Remove a favorite
 */
export async function removeFavorite(userId: string, storeId: string): Promise<boolean> {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('user_id', userId)
    .eq('store_id', storeId);

  return !error;
}

/**
 * Fetch orders for a user by ID
 */
export async function fetchOrdersByUserId(userId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, profiles!orders_user_id_fkey(phone)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map(o => ({
    id: o.id.toString(),
    userId: o.user_id || undefined,
    storeId: o.store_id || undefined,
    customerName: o.customer_name,
    phone: o.profiles?.phone || '',
    location: o.delivery_lat && o.delivery_lng 
      ? { lat: o.delivery_lat, lng: o.delivery_lng }
      : null,
    items: o.items || [],
    textOrder: o.text_order_notes,
    prescriptionImage: o.prescription_base64,
    paymentReceiptImage: o.payment_receipt_base64,
    total: o.total_products,
    status: o.status as OrderStatus,
    paymentMethod: o.payment_method as 'cash' | 'transfer',
    timestamp: new Date(o.created_at).getTime(),
    category: o.category_name || 'Autre',
    storeName: o.store_name
  }));
}

/**
 * Save an order to the database
 */
export async function saveOrderToDb(order: Order): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const dbOrder = {
    user_id: order.userId,
    store_id: order.storeId,
    customer_name: order.customerName,
    status: order.status,
    total_products: order.total,
    total_final: order.total + 15,
    delivery_fee: 15,
    payment_method: order.paymentMethod,
    payment_receipt_base64: order.paymentReceiptImage,
    prescription_base64: order.prescriptionImage,
    text_order_notes: order.textOrder,
    delivery_lat: order.location?.lat,
    delivery_lng: order.location?.lng,
    category_name: order.category,
    store_name: order.storeName,
    items: order.items
  };

  const { data, error } = await supabase
    .from('orders')
    .insert([dbOrder])
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, orderId: data.id.toString() };
}

/**
 * Update order status
 */
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean> {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId);

  return !error;
}

/**
 * Update driver rating for an order
 */
export async function updateDriverRating(orderId: string, driverRating: number): Promise<boolean> {
  // Validate rating is between 1-5
  if (driverRating < 1 || driverRating > 5) {
    console.error('Invalid driver rating. Must be between 1 and 5.');
    return false;
  }

  const { error } = await supabase
    .from('orders')
    .update({ driver_rating: driverRating })
    .eq('id', orderId);

  if (error) {
    console.error('Error updating driver rating:', error);
    return false;
  }

  return true;
}
