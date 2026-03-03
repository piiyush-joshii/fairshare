'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/lib/utils';
import {
    LayoutDashboard,
    Users,
    UserPlus,
    Receipt,
    BarChart3,
    Bell,
    Settings,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Plus,
    Search,
    Crown,
    Sparkles,
    Trash2,
} from 'lucide-react';

export default function Sidebar() {
    const {
        activeTab,
        setActiveTab,
        groups,
        friends,
        sidebarOpen,
        setSidebarOpen,
        setShowAddGroup,
        setShowAddFriend,
        setSelectedGroupId,
        setSelectedFriendId,
        notifications,
        deleteGroup,
        removeFriend,
    } = useAppStore();

    const unreadCount = notifications.filter(n => !n.read).length;

    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'activity', label: 'Recent Activity', icon: Receipt },
        { id: 'all-expenses', label: 'All Expenses', icon: Receipt },
    ];

    const bottomItems = [
        { id: 'ai-insights', label: 'AI Insights', icon: Sparkles, pro: true },
        { id: 'charts', label: 'Charts', icon: BarChart3, pro: true },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        { id: 'settings', label: 'Settings', icon: Settings },
    ];

    return (
        <aside
            className={`sidebar ${sidebarOpen ? 'sidebar--open' : 'sidebar--closed'}`}
        >
            {/* Logo */}
            <div className="sidebar__logo">
                {sidebarOpen ? (
                    <>
                        <div className="sidebar__logo-icon">
                            <span>F</span>
                        </div>
                        <div className="sidebar__logo-text">
                            <h1>FairShare</h1>
                        </div>
                    </>
                ) : (
                    <div className="sidebar__logo-icon sidebar__logo-icon--small">
                        <span>F</span>
                    </div>
                )}
                <button
                    className="sidebar__toggle"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    aria-label="Toggle sidebar"
                >
                    {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                </button>
            </div>

            {/* Main Nav */}
            <nav className="sidebar__nav">
                <ul className="sidebar__list">
                    {navItems.map(item => (
                        <li key={item.id}>
                            <button
                                className={`sidebar__item ${activeTab === item.id ? 'sidebar__item--active' : ''}`}
                                onClick={() => {
                                    setActiveTab(item.id);
                                    setSelectedGroupId(null);
                                    setSelectedFriendId(null);
                                }}
                            >
                                <item.icon size={20} />
                                {sidebarOpen && <span>{item.label}</span>}
                            </button>
                        </li>
                    ))}
                </ul>

                {/* Groups Section */}
                {sidebarOpen && (
                    <div className="sidebar__section">
                        <div className="sidebar__section-header">
                            <span>GROUPS</span>
                            <button
                                className="sidebar__add-btn"
                                onClick={() => setShowAddGroup(true)}
                                aria-label="Add group"
                            >
                                <Plus size={14} />
                            </button>
                        </div>
                        <ul className="sidebar__list">
                            {groups.map(group => {
                                const groupIcon = group.type === 'home' ? '🏠' : group.type === 'trip' ? '✈️' : group.type === 'couple' ? '❤️' : '📋';
                                return (
                                    <li key={group.id} className="sidebar__item-row">
                                        <button
                                            className={`sidebar__item sidebar__item--sub ${activeTab === 'group' && useAppStore.getState().selectedGroupId === group.id ? 'sidebar__item--active' : ''}`}
                                            onClick={() => {
                                                setActiveTab('group');
                                                setSelectedGroupId(group.id);
                                                setSelectedFriendId(null);
                                            }}
                                        >
                                            <span className="sidebar__item-icon">{groupIcon}</span>
                                            <span className="sidebar__item-label">{group.name}</span>
                                        </button>
                                        <button
                                            className="sidebar__delete-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (confirm(`Delete group "${group.name}"? This will also remove all expenses and payments in this group.`)) {
                                                    deleteGroup(group.id);
                                                }
                                            }}
                                            aria-label={`Delete ${group.name}`}
                                            title={`Delete ${group.name}`}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}

                {/* Friends Section */}
                {sidebarOpen && (
                    <div className="sidebar__section">
                        <div className="sidebar__section-header">
                            <span>FRIENDS</span>
                            <button
                                className="sidebar__add-btn"
                                onClick={() => setShowAddFriend(true)}
                                aria-label="Add friend"
                            >
                                <Plus size={14} />
                            </button>
                        </div>
                        <ul className="sidebar__list">
                            {friends.map(friend => (
                                <li key={friend.id} className="sidebar__item-row">
                                    <button
                                        className={`sidebar__item sidebar__item--sub ${activeTab === 'friend' && useAppStore.getState().selectedFriendId === friend.id ? 'sidebar__item--active' : ''}`}
                                        onClick={() => {
                                            setActiveTab('friend');
                                            setSelectedFriendId(friend.id);
                                            setSelectedGroupId(null);
                                        }}
                                    >
                                        <span className="sidebar__friend-dot" style={{
                                            backgroundColor: friend.balance > 0 ? '#10B981' : friend.balance < 0 ? '#EF4444' : '#6B7280'
                                        }} />
                                        <span className="sidebar__item-label">{friend.user.name}</span>
                                        {friend.balance !== 0 && (
                                            <span className={`sidebar__balance ${friend.balance > 0 ? 'sidebar__balance--positive' : 'sidebar__balance--negative'}`}>
                                                {formatCurrency(Math.abs(friend.balance), friend.currency)}
                                            </span>
                                        )}
                                    </button>
                                    <button
                                        className="sidebar__delete-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm(`Remove "${friend.user.name}"? This will also delete all shared expenses and payments with them.`)) {
                                                removeFriend(friend.id);
                                            }
                                        }}
                                        aria-label={`Remove ${friend.user.name}`}
                                        title={`Remove ${friend.user.name}`}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </nav>

            {/* Bottom Nav */}
            <div className="sidebar__bottom">
                <ul className="sidebar__list">
                    {bottomItems.map(item => (
                        <li key={item.id}>
                            <button
                                className={`sidebar__item ${activeTab === item.id ? 'sidebar__item--active' : ''}`}
                                onClick={() => {
                                    setActiveTab(item.id);
                                    setSelectedGroupId(null);
                                    setSelectedFriendId(null);
                                }}
                            >
                                <div className="sidebar__item-icon-wrap">
                                    <item.icon size={20} />
                                    {item.badge && item.badge > 0 && (
                                        <span className="sidebar__badge">{item.badge}</span>
                                    )}
                                </div>
                                {sidebarOpen && (
                                    <span>
                                        {item.label}
                                    </span>
                                )}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    );
}
