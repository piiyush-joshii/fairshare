'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatDate } from '@/lib/utils';
import { Bell, Check, CheckCheck, Trash2, Receipt, DollarSign, Clock, Users, UserPlus } from 'lucide-react';

export default function Notifications() {
    const { notifications, markNotificationRead, markAllNotificationsRead } = useAppStore();
    const unreadCount = notifications.filter(n => !n.read).length;

    const getNotifIcon = (type: string) => {
        switch (type) {
            case 'expense': return <Receipt size={16} />;
            case 'payment': return <DollarSign size={16} />;
            case 'reminder': return <Clock size={16} />;
            case 'group': return <Users size={16} />;
            case 'friend': return <UserPlus size={16} />;
            default: return <Bell size={16} />;
        }
    };

    const getNotifColor = (type: string) => {
        switch (type) {
            case 'expense': return '#5BC5A7';
            case 'payment': return '#3B82F6';
            case 'reminder': return '#F59E0B';
            case 'group': return '#8B5CF6';
            case 'friend': return '#EC4899';
            default: return '#6B7280';
        }
    };

    return (
        <div className="notifications-page">
            <div className="notifications-page__header">
                <div>
                    <h1>Notifications</h1>
                    <p>{unreadCount} unread</p>
                </div>
                {unreadCount > 0 && (
                    <button className="btn btn--secondary btn--sm" onClick={markAllNotificationsRead}>
                        <CheckCheck size={16} /> Mark all read
                    </button>
                )}
            </div>

            <div className="notification-list">
                {notifications.map(notif => (
                    <div
                        key={notif.id}
                        className={`notification-item ${!notif.read ? 'notification-item--unread' : ''}`}
                        onClick={() => markNotificationRead(notif.id)}
                    >
                        <div
                            className="notification-item__icon"
                            style={{ backgroundColor: getNotifColor(notif.type) + '20', color: getNotifColor(notif.type) }}
                        >
                            {getNotifIcon(notif.type)}
                        </div>
                        <div className="notification-item__content">
                            <span className="notification-item__title">{notif.title}</span>
                            <p className="notification-item__message">{notif.message}</p>
                            <span className="notification-item__time">{formatDate(notif.createdAt)}</span>
                        </div>
                        {!notif.read && <div className="notification-item__dot" />}
                    </div>
                ))}
            </div>
        </div>
    );
}
