import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Notification } from '../types';
import { supabase } from '../lib/supabase';
import {
    getUserNotifications,
    getUnreadCount,
    markAsRead,
    subscribeToNotifications,
    formatNotificationTime,
    getNotificationColor
} from '../lib/notificationService';

interface NotificationBellProps {
    onNotificationClick?: () => void;
}

const NotificationBell: React.FC<NotificationBellProps> = ({ onNotificationClick }) => {
    const [unreadCount, setUnreadCount] = useState(0);
    const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        const initUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserId(user.id);
                loadNotifications(user.id);
                setupRealtimeSubscription(user.id);
            }
        };
        initUser();
    }, []);

    const loadNotifications = async (uid: string) => {
        // Get unread count
        const count = await getUnreadCount(uid);
        setUnreadCount(count);

        // Get recent notifications
        const { data } = await getUserNotifications(uid, { limit: 5 });
        if (data) {
            setRecentNotifications(data);
        }
    };

    const setupRealtimeSubscription = (uid: string) => {
        const channel = subscribeToNotifications(uid, {
            onInsert: (notification) => {
                setRecentNotifications(prev => [notification, ...prev.slice(0, 4)]);
                setUnreadCount(prev => prev + 1);
            },
            onUpdate: (notification) => {
                setRecentNotifications(prev =>
                    prev.map(n => n.id === notification.id ? notification : n)
                );
                if (notification.read) {
                    setUnreadCount(prev => Math.max(0, prev - 1));
                }
            }
        });

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const handleNotificationClick = async (notification: Notification) => {
        if (!notification.read) {
            await markAsRead(notification.id);
        }
        setShowDropdown(false);
        if (onNotificationClick) {
            onNotificationClick();
        }
    };

    if (!userId) return null;

    return (
        <div className="relative">
            <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="relative p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
                <Bell className="w-6 h-6 text-slate-700" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black rounded-full w-5 h-5 flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            {showDropdown && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowDropdown(false)}
                    />

                    {/* Dropdown Content */}
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 max-h-[500px] overflow-hidden flex flex-col">
                        {/* Header */}
                        <div className="p-4 border-b border-slate-200">
                            <h3 className="font-black text-slate-800">Notifications</h3>
                            {unreadCount > 0 && (
                                <p className="text-xs text-slate-500 mt-1">{unreadCount} non lues</p>
                            )}
                        </div>

                        {/* Notifications List */}
                        <div className="overflow-y-auto flex-1">
                            {recentNotifications.length === 0 ? (
                                <div className="p-8 text-center">
                                    <Bell className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                                    <p className="text-sm text-slate-500">Aucune notification</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {recentNotifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            onClick={() => handleNotificationClick(notification)}
                                            className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors ${!notification.read ? 'bg-orange-50/30' : ''
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`p-2 rounded-lg flex-shrink-0 ${getNotificationColor(notification.type)}`}>
                                                    <Bell className="w-4 h-4" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h4 className="font-bold text-sm text-slate-800">{notification.title}</h4>
                                                        {!notification.read && (
                                                            <div className="w-2 h-2 bg-orange-600 rounded-full flex-shrink-0 mt-1"></div>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{notification.message}</p>
                                                    <p className="text-[10px] text-slate-400 mt-1">
                                                        {formatNotificationTime(notification.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        {recentNotifications.length > 0 && (
                            <div className="p-3 border-t border-slate-200">
                                <button
                                    onClick={() => {
                                        setShowDropdown(false);
                                        if (onNotificationClick) {
                                            onNotificationClick();
                                        }
                                    }}
                                    className="w-full text-center text-sm font-bold text-orange-600 hover:text-orange-700 py-2"
                                >
                                    Voir toutes les notifications
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationBell;
