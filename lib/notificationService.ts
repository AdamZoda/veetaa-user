import { supabase } from './supabase';
import { Notification, NotificationPreferences, NotificationType } from '../types';

/**
 * Notification Service
 * Handles all notification-related operations including CRUD, real-time subscriptions, and preferences
 */

// ============================================================================
// NOTIFICATION CRUD OPERATIONS
// ============================================================================

/**
 * Fetch user notifications with optional filtering
 */
export async function getUserNotifications(
    userId: string,
    options: {
        limit?: number;
        unreadOnly?: boolean;
        type?: NotificationType;
    } = {}
) {
    const { limit = 50, unreadOnly = false, type } = options;

    let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (unreadOnly) {
        query = query.eq('read', false);
    }

    if (type) {
        query = query.eq('type', type);
    }

    const { data, error } = await query;
    return { data: data as Notification[] | null, error };
}

/**
 * Get count of unread notifications
 */
export async function getUnreadCount(userId: string): Promise<number> {
    const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('read', false);

    if (error) {
        console.error('Error getting unread count:', error);
        return 0;
    }

    return count || 0;
}

/**
 * Mark a single notification as read
 */
export async function markAsRead(notificationId: string) {
    const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

    return { error };
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllAsRead(userId: string) {
    const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);

    return { error };
}

/**
 * Delete a single notification
 */
export async function deleteNotification(notificationId: string) {
    const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

    return { error };
}

/**
 * Delete all read notifications for a user
 */
export async function deleteAllRead(userId: string) {
    const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .eq('read', true);

    return { error };
}

/**
 * Manually create a notification (for testing or admin purposes)
 */
export async function createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    data?: any
) {
    const { data: notification, error } = await supabase
        .from('notifications')
        .insert({
            user_id: userId,
            type,
            title,
            message,
            data
        })
        .select()
        .single();

    return { data: notification as Notification | null, error };
}

// ============================================================================
// REAL-TIME SUBSCRIPTIONS
// ============================================================================

/**
 * Subscribe to real-time notification updates for a user
 * Returns a channel that can be unsubscribed from
 */
export function subscribeToNotifications(
    userId: string,
    callbacks: {
        onInsert?: (notification: Notification) => void;
        onUpdate?: (notification: Notification) => void;
        onDelete?: (notificationId: string) => void;
    }
) {
    const channel = supabase
        .channel(`notifications:${userId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                if (callbacks.onInsert) {
                    callbacks.onInsert(payload.new as Notification);
                }
            }
        )
        .on(
            'postgres_changes',
            {
                event: 'UPDATE',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                if (callbacks.onUpdate) {
                    callbacks.onUpdate(payload.new as Notification);
                }
            }
        )
        .on(
            'postgres_changes',
            {
                event: 'DELETE',
                schema: 'public',
                table: 'notifications',
                filter: `user_id=eq.${userId}`
            },
            (payload) => {
                if (callbacks.onDelete) {
                    callbacks.onDelete(payload.old.id);
                }
            }
        )
        .subscribe();

    return channel;
}

/**
 * Unsubscribe from notification updates
 */
export async function unsubscribeFromNotifications(channel: any) {
    await supabase.removeChannel(channel);
}

// ============================================================================
// NOTIFICATION PREFERENCES
// ============================================================================

/**
 * Get user's notification preferences
 * Creates default preferences if they don't exist
 */
export async function getPreferences(userId: string) {
    const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();

    // If no preferences exist, create defaults
    if (error && error.code === 'PGRST116') {
        const defaultPrefs = {
            user_id: userId,
            order_updates: true,
            delivery_alerts: true,
            promotions: true,
            new_products: false,
            chat_messages: true,
            email_notifications: false
        };

        const { data: newData, error: insertError } = await supabase
            .from('notification_preferences')
            .insert(defaultPrefs)
            .select()
            .single();

        return { data: newData as NotificationPreferences | null, error: insertError };
    }

    return { data: data as NotificationPreferences | null, error };
}

/**
 * Save/update user's notification preferences
 */
export async function savePreferences(
    userId: string,
    preferences: Omit<NotificationPreferences, 'user_id' | 'updated_at'>
) {
    const { data, error } = await supabase
        .from('notification_preferences')
        .upsert({
            user_id: userId,
            ...preferences,
            updated_at: new Date().toISOString()
        })
        .select()
        .single();

    return { data: data as NotificationPreferences | null, error };
}

// ============================================================================
// DEVICE TOKENS (for push notifications)
// ============================================================================

/**
 * Save device token for push notifications
 */
export async function saveDeviceToken(
    userId: string,
    token: string,
    platform: 'ios' | 'android' | 'web'
) {
    const { data, error } = await supabase
        .from('device_tokens')
        .upsert({
            user_id: userId,
            token,
            platform,
            last_used_at: new Date().toISOString()
        })
        .select()
        .single();

    return { data, error };
}

/**
 * Get all device tokens for a user
 */
export async function getDeviceTokens(userId: string) {
    const { data, error } = await supabase
        .from('device_tokens')
        .select('*')
        .eq('user_id', userId);

    return { data, error };
}

/**
 * Remove a device token
 */
export async function removeDeviceToken(token: string) {
    const { error } = await supabase
        .from('device_tokens')
        .delete()
        .eq('token', token);

    return { error };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get notification icon based on type
 */
export function getNotificationIcon(type: NotificationType): string {
    const icons: Record<NotificationType, string> = {
        order_update: '📦',
        delivery_alert: '🚚',
        promotion: '🏷️',
        new_product: '✨',
        chat_message: '💬',
        system: '🔔'
    };
    return icons[type] || '🔔';
}

/**
 * Get notification color based on type
 */
export function getNotificationColor(type: NotificationType): string {
    const colors: Record<NotificationType, string> = {
        order_update: 'text-orange-500 bg-orange-50',
        delivery_alert: 'text-blue-500 bg-blue-50',
        promotion: 'text-red-500 bg-red-50',
        new_product: 'text-emerald-500 bg-emerald-50',
        chat_message: 'text-purple-500 bg-purple-50',
        system: 'text-slate-500 bg-slate-50'
    };
    return colors[type] || 'text-slate-500 bg-slate-50';
}

/**
 * Format notification time (e.g., "2 hours ago", "Just now")
 */
export function formatNotificationTime(timestamp: string): string {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffMs = now.getTime() - notificationTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return notificationTime.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short'
    });
}
