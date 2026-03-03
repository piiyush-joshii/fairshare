'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatDate, formatCurrency } from '@/lib/utils';
import { Receipt, DollarSign, Users, UserPlus, Trash2 } from 'lucide-react';

export default function ActivityFeed() {
    const { activities } = useAppStore();

    const getActivityIcon = (type: string) => {
        switch (type) {
            case 'expense_added': return <Receipt size={16} />;
            case 'expense_updated': return <Receipt size={16} />;
            case 'expense_deleted': return <Trash2 size={16} />;
            case 'payment': return <DollarSign size={16} />;
            case 'group_created': return <Users size={16} />;
            case 'friend_added': return <UserPlus size={16} />;
            default: return <Receipt size={16} />;
        }
    };

    const getActivityColor = (type: string) => {
        switch (type) {
            case 'expense_added': return '#5BC5A7';
            case 'expense_updated': return '#F59E0B';
            case 'expense_deleted': return '#EF4444';
            case 'payment': return '#3B82F6';
            case 'group_created': return '#8B5CF6';
            case 'friend_added': return '#EC4899';
            default: return '#6B7280';
        }
    };

    return (
        <div className="activity-feed">
            <div className="activity-feed__header">
                <h1>Recent Activity</h1>
                <p>{activities.length} activities</p>
            </div>

            <div className="activity-list">
                {activities.map(activity => (
                    <div key={activity.id} className="activity-item">
                        <div
                            className="activity-item__icon"
                            style={{ backgroundColor: getActivityColor(activity.type) + '20', color: getActivityColor(activity.type) }}
                        >
                            {getActivityIcon(activity.type)}
                        </div>
                        <div className="activity-item__content">
                            <p className="activity-item__description">{activity.description}</p>
                            {activity.amount && (
                                <span className="activity-item__amount">
                                    {formatCurrency(activity.amount, activity.currency)}
                                </span>
                            )}
                            <span className="activity-item__time">{formatDate(activity.createdAt)}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
