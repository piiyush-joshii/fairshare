'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import LoginPage from '@/components/LoginPage';
import Sidebar from '@/components/Sidebar';
import Dashboard from '@/components/Dashboard';
import AllExpenses from '@/components/AllExpenses';
import ActivityFeed from '@/components/ActivityFeed';
import GroupDetail from '@/components/GroupDetail';
import FriendDetail from '@/components/FriendDetail';
import Charts from '@/components/Charts';
import AIInsights from '@/components/AIInsights';
import Notifications from '@/components/Notifications';
import SettingsPage from '@/components/SettingsPage';
import AddExpenseModal from '@/components/AddExpenseModal';
import SettleUpModal from '@/components/SettleUpModal';
import AddGroupModal from '@/components/AddGroupModal';
import AddFriendModal from '@/components/AddFriendModal';
import { Plus, Send } from 'lucide-react';
import { Loader2 } from 'lucide-react';

function LoadingScreen() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: 'var(--bg-primary)',
      flexDirection: 'column',
      gap: '1rem',
    }}>
      <Loader2 size={40} className="spin" style={{ color: 'var(--green)' }} />
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading FairShare...</p>
    </div>
  );
}

function AppContent() {
  const { user, isAuthenticated, isLoading: authLoading, initialize } = useAuthStore();
  const { activeTab, setShowAddExpense, setShowSettleUp, sidebarOpen, loadUserData, isDataLoaded } = useAppStore();
  const [appReady, setAppReady] = useState(false);

  // Initialize auth on mount
  useEffect(() => {
    initialize().then(() => setAppReady(true));
  }, [initialize]);

  // When user logs in, load their data from Supabase
  useEffect(() => {
    if (user && isAuthenticated) {
      loadUserData(user.id);
    }
  }, [user, isAuthenticated, loadUserData]);

  // Show loading while auth is initializing
  if (!appReady || authLoading) {
    return <LoadingScreen />;
  }

  // Show login if not authenticated
  if (!isAuthenticated || !user) {
    return <LoginPage />;
  }

  // Show loading while data is being fetched
  if (!isDataLoaded) {
    return <LoadingScreen />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'all-expenses': return <AllExpenses />;
      case 'activity': return <ActivityFeed />;
      case 'group': return <GroupDetail />;
      case 'friend': return <FriendDetail />;
      case 'charts': return <Charts />;
      case 'ai-insights': return <AIInsights />;
      case 'notifications': return <Notifications />;
      case 'settings': return <SettingsPage />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app">
      <Sidebar />
      <main className="app__main">
        {renderContent()}

        {/* FAB buttons */}
        <div style={{
          position: 'fixed', bottom: '2rem', right: '2rem',
          display: 'flex', flexDirection: 'column', gap: '0.75rem', zIndex: 30,
        }}>
          <button
            className="btn btn--secondary"
            style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0, justifyContent: 'center', boxShadow: 'var(--shadow)' }}
            onClick={() => setShowSettleUp(true)}
            aria-label="Settle up"
          >
            <Send size={18} />
          </button>
          <button
            className="btn btn--primary"
            style={{ borderRadius: '50%', width: '56px', height: '56px', padding: 0, justifyContent: 'center', boxShadow: '0 4px 20px rgba(91,197,167,0.4)' }}
            onClick={() => setShowAddExpense(true)}
            aria-label="Add expense"
          >
            <Plus size={24} />
          </button>
        </div>
      </main>

      <AddExpenseModal />
      <SettleUpModal />
      <AddGroupModal />
      <AddFriendModal />
    </div>
  );
}

export default function Home() {
  return <AppContent />;
}
