import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Expense, Group, Friend, Payment, Activity, Notification } from '@/types';
import * as db from '@/lib/supabase-service';

interface AppState {
    currentUserId: string;
    expenses: Expense[];
    groups: Group[];
    friends: Friend[];
    payments: Payment[];
    activities: Activity[];
    notifications: Notification[];
    isDataLoaded: boolean;

    activeTab: string;
    selectedGroupId: string | null;
    selectedFriendId: string | null;
    searchQuery: string;
    showAddExpense: boolean;
    showSettleUp: boolean;
    showAddGroup: boolean;
    showAddFriend: boolean;
    sidebarOpen: boolean;

    // Data loading
    loadUserData: (userId: string) => Promise<void>;

    // CRUD operations
    addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
    updateExpense: (id: string, updates: Partial<Expense>) => void;
    deleteExpense: (id: string) => Promise<void>;
    addGroup: (group: Omit<Group, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
    updateGroup: (id: string, updates: Partial<Group>) => void;
    deleteGroup: (id: string) => Promise<void>;
    addFriend: (friend: Omit<Friend, 'id' | 'addedAt'>) => Promise<void>;
    removeFriend: (id: string) => Promise<void>;
    addPayment: (payment: Omit<Payment, 'id' | 'createdAt'>) => Promise<void>;
    markNotificationRead: (id: string) => void;
    markAllNotificationsRead: () => void;

    setActiveTab: (tab: string) => void;
    setSelectedGroupId: (id: string | null) => void;
    setSelectedFriendId: (id: string | null) => void;
    setSearchQuery: (query: string) => void;
    setShowAddExpense: (show: boolean) => void;
    setShowSettleUp: (show: boolean) => void;
    setShowAddGroup: (show: boolean) => void;
    setShowAddFriend: (show: boolean) => void;
    setSidebarOpen: (open: boolean) => void;

    // Legacy support
    initForUser: (userId: string, isAdmin: boolean) => void;
    resetAllData: () => void;
}

export const useAppStore = create<AppState>()(
    (set, get) => ({
        currentUserId: '',
        expenses: [],
        groups: [],
        friends: [],
        payments: [],
        activities: [],
        notifications: [],
        isDataLoaded: false,

        activeTab: 'dashboard',
        selectedGroupId: null,
        selectedFriendId: null,
        searchQuery: '',
        showAddExpense: false,
        showSettleUp: false,
        showAddGroup: false,
        showAddFriend: false,
        sidebarOpen: true,

        // Load all user data from Supabase
        loadUserData: async (userId: string) => {
            try {
                set({ currentUserId: userId, isDataLoaded: false });

                const [
                    groupsData,
                    friendsData,
                    expensesData,
                    paymentsData,
                    activitiesData,
                    notificationsData,
                ] = await Promise.all([
                    db.fetchGroups(),
                    db.fetchFriends(userId),
                    db.fetchExpenses(userId),
                    db.fetchPayments(userId),
                    db.fetchActivities(userId),
                    db.fetchNotifications(userId),
                ]);

                // Transform groups: fetch members for each group
                const groupsWithMembers: Group[] = await Promise.all(
                    groupsData.map(async (g: any) => {
                        const members = await db.fetchGroupMembers(g.id);
                        return {
                            id: g.id,
                            name: g.name,
                            type: g.type,
                            members: members.map((m: any) => ({
                                userId: m.user_id,
                                name: m.name,
                                email: m.email,
                            })),
                            createdAt: g.created_at,
                            updatedAt: g.updated_at,
                            simplifyDebts: g.simplify_debts,
                            category: g.category,
                        };
                    })
                );

                // Transform friends
                const friendsList: Friend[] = friendsData.map((f: any) => ({
                    id: f.id,
                    user: {
                        id: f.friend_user_id || f.id,
                        name: f.friend_name,
                        email: f.friend_email,
                        defaultCurrency: f.currency || 'INR',
                    },
                    balance: parseFloat(f.balance) || 0,
                    currency: f.currency,
                    addedAt: f.added_at,
                }));

                // Transform expenses
                const expensesList: Expense[] = expensesData.map((e: any) => ({
                    id: e.id,
                    description: e.description,
                    amount: parseFloat(e.amount),
                    currency: e.currency,
                    category: e.category,
                    paidBy: e.paid_by,
                    splitType: e.split_type,
                    splits: (e.expense_splits || []).map((s: any) => ({
                        userId: s.user_id,
                        amount: parseFloat(s.amount),
                        percentage: s.percentage ? parseFloat(s.percentage) : undefined,
                        shares: s.shares || undefined,
                        isPayer: s.is_payer,
                    })),
                    groupId: e.group_id || undefined,
                    date: e.date,
                    createdAt: e.created_at,
                    updatedAt: e.updated_at,
                    isRecurring: e.is_recurring,
                    recurringFrequency: e.recurring_frequency || undefined,
                    notes: e.notes || undefined,
                }));

                // Transform payments
                const paymentsList: Payment[] = paymentsData.map((p: any) => ({
                    id: p.id,
                    fromUserId: p.from_user_id,
                    toUserId: p.to_user_id,
                    amount: parseFloat(p.amount),
                    currency: p.currency,
                    groupId: p.group_id || undefined,
                    date: p.date,
                    createdAt: p.created_at,
                    method: p.method,
                    notes: p.notes || undefined,
                }));

                // Transform activities
                const activitiesList: Activity[] = activitiesData.map((a: any) => ({
                    id: a.id,
                    type: a.type,
                    description: a.description,
                    amount: a.amount ? parseFloat(a.amount) : undefined,
                    currency: a.currency || undefined,
                    userId: a.user_id,
                    groupId: a.group_id || undefined,
                    relatedId: a.related_id || undefined,
                    createdAt: a.created_at,
                }));

                // Transform notifications
                const notificationsList: Notification[] = notificationsData.map((n: any) => ({
                    id: n.id,
                    type: n.type,
                    title: n.title,
                    message: n.message,
                    read: n.read,
                    createdAt: n.created_at,
                    relatedId: n.related_id || undefined,
                }));

                set({
                    groups: groupsWithMembers,
                    friends: friendsList,
                    expenses: expensesList,
                    payments: paymentsList,
                    activities: activitiesList,
                    notifications: notificationsList,
                    isDataLoaded: true,
                    activeTab: 'dashboard',
                });
            } catch (error) {
                console.error('Error loading user data:', error);
                set({ isDataLoaded: true });
            }
        },

        // Legacy init (for backward compatibility)
        initForUser: (userId: string) => {
            const state = get();
            if (state.currentUserId === userId && state.isDataLoaded) return;
            get().loadUserData(userId);
        },

        addExpense: async (expense) => {
            const userId = get().currentUserId;
            const tempId = uuidv4();
            const now = new Date().toISOString();

            // Optimistic update
            const newExpense: Expense = { ...expense, id: tempId, createdAt: now, updatedAt: now };
            set(s => ({ expenses: [newExpense, ...s.expenses] }));

            try {
                const created = await db.createExpense(
                    {
                        description: expense.description,
                        amount: expense.amount,
                        currency: expense.currency,
                        category: expense.category,
                        paid_by: expense.paidBy,
                        split_type: expense.splitType,
                        group_id: expense.groupId,
                        date: expense.date,
                        notes: expense.notes,
                        is_recurring: expense.isRecurring || false,
                        recurring_frequency: expense.recurringFrequency,
                    },
                    expense.splits.map(s => ({
                        user_id: s.userId,
                        amount: s.amount,
                        percentage: s.percentage,
                        shares: s.shares,
                        is_payer: s.isPayer,
                    })),
                    userId
                );

                // Replace temp ID with real ID
                set(s => ({
                    expenses: s.expenses.map(e =>
                        e.id === tempId ? { ...e, id: created.id, createdAt: created.created_at } : e
                    ),
                }));
            } catch (error) {
                console.error('Error creating expense:', error);
                // Rollback
                set(s => ({ expenses: s.expenses.filter(e => e.id !== tempId) }));
            }
        },

        updateExpense: (id, updates) => {
            set(s => ({
                expenses: s.expenses.map(e =>
                    e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e
                ),
            }));
        },

        deleteExpense: async (id) => {
            const userId = get().currentUserId;
            const expense = get().expenses.find(e => e.id === id);

            // Optimistic update
            set(s => ({ expenses: s.expenses.filter(e => e.id !== id) }));

            try {
                await db.deleteExpenseFromDB(id, userId);
            } catch (error) {
                console.error('Error deleting expense:', error);
                // Rollback
                if (expense) {
                    set(s => ({ expenses: [expense, ...s.expenses] }));
                }
            }
        },

        addGroup: async (group) => {
            const userId = get().currentUserId;
            const tempId = uuidv4();
            const now = new Date().toISOString();

            // Optimistic update
            const newGroup: Group = { ...group, id: tempId, createdAt: now, updatedAt: now };
            set(s => ({ groups: [newGroup, ...s.groups] }));

            try {
                const created = await db.createGroup(
                    {
                        name: group.name,
                        type: group.type,
                        simplify_debts: group.simplifyDebts ?? true,
                        category: group.category || 'other',
                    },
                    group.members.map(m => ({
                        user_id: m.userId,
                        name: m.name,
                        email: m.email,
                    })),
                    userId
                );

                // Replace temp ID
                set(s => ({
                    groups: s.groups.map(g =>
                        g.id === tempId ? { ...g, id: created.id, createdAt: created.created_at } : g
                    ),
                }));
            } catch (error) {
                console.error('Error creating group:', error);
                set(s => ({ groups: s.groups.filter(g => g.id !== tempId) }));
            }
        },

        updateGroup: (id, updates) => {
            set(s => ({
                groups: s.groups.map(g =>
                    g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
                ),
            }));
        },

        deleteGroup: async (id) => {
            const userId = get().currentUserId;
            const group = get().groups.find(g => g.id === id);

            // Optimistic update
            set(s => ({
                groups: s.groups.filter(g => g.id !== id),
                expenses: s.expenses.filter(e => e.groupId !== id),
                payments: s.payments.filter(p => p.groupId !== id),
                activeTab: s.selectedGroupId === id ? 'dashboard' : s.activeTab,
                selectedGroupId: s.selectedGroupId === id ? null : s.selectedGroupId,
            }));

            try {
                await db.deleteGroupFromDB(id, userId);
            } catch (error) {
                console.error('Error deleting group:', error);
                // Rollback
                if (group) {
                    set(s => ({ groups: [group, ...s.groups] }));
                }
            }
        },

        addFriend: async (friend) => {
            const userId = get().currentUserId;
            const tempId = uuidv4();

            // Optimistic update
            const newFriend: Friend = { ...friend, id: tempId, addedAt: new Date().toISOString() };
            set(s => ({ friends: [...s.friends, newFriend] }));

            try {
                const created = await db.addFriendToDB(userId, {
                    friend_name: friend.user.name,
                    friend_email: friend.user.email,
                    currency: friend.currency,
                });

                set(s => ({
                    friends: s.friends.map(f =>
                        f.id === tempId ? { ...f, id: created.id } : f
                    ),
                }));
            } catch (error) {
                console.error('Error adding friend:', error);
                set(s => ({ friends: s.friends.filter(f => f.id !== tempId) }));
            }
        },

        removeFriend: async (id) => {
            const userId = get().currentUserId;
            const friend = get().friends.find(f => f.id === id);

            // Optimistic update
            set(s => ({
                friends: s.friends.filter(f => f.id !== id),
                activeTab: s.selectedFriendId === id ? 'dashboard' : s.activeTab,
                selectedFriendId: s.selectedFriendId === id ? null : s.selectedFriendId,
            }));

            try {
                await db.removeFriendFromDB(id, userId);
            } catch (error) {
                console.error('Error removing friend:', error);
                if (friend) {
                    set(s => ({ friends: [...s.friends, friend] }));
                }
            }
        },

        addPayment: async (payment) => {
            const userId = get().currentUserId;
            const tempId = uuidv4();
            const now = new Date().toISOString();

            const newPayment: Payment = { ...payment, id: tempId, createdAt: now };
            set(s => ({ payments: [newPayment, ...s.payments] }));

            try {
                const created = await db.createPayment(
                    {
                        from_user_id: payment.fromUserId,
                        to_user_id: payment.toUserId,
                        amount: payment.amount,
                        currency: payment.currency,
                        group_id: payment.groupId,
                        date: payment.date,
                        method: payment.method || 'cash',
                        notes: payment.notes,
                    },
                    userId
                );

                set(s => ({
                    payments: s.payments.map(p =>
                        p.id === tempId ? { ...p, id: created.id } : p
                    ),
                }));
            } catch (error) {
                console.error('Error creating payment:', error);
                set(s => ({ payments: s.payments.filter(p => p.id !== tempId) }));
            }
        },

        markNotificationRead: (id) => {
            set(s => ({
                notifications: s.notifications.map(n =>
                    n.id === id ? { ...n, read: true } : n
                ),
            }));
            db.markNotificationReadInDB(id).catch(console.error);
        },

        markAllNotificationsRead: () => {
            const userId = get().currentUserId;
            set(s => ({
                notifications: s.notifications.map(n => ({ ...n, read: true })),
            }));
            db.markAllNotificationsReadInDB(userId).catch(console.error);
        },

        setActiveTab: (tab) => set({ activeTab: tab }),
        setSelectedGroupId: (id) => set({ selectedGroupId: id }),
        setSelectedFriendId: (id) => set({ selectedFriendId: id }),
        setSearchQuery: (query) => set({ searchQuery: query }),
        setShowAddExpense: (show) => set({ showAddExpense: show }),
        setShowSettleUp: (show) => set({ showSettleUp: show }),
        setShowAddGroup: (show) => set({ showAddGroup: show }),
        setShowAddFriend: (show) => set({ showAddFriend: show }),
        setSidebarOpen: (open) => set({ sidebarOpen: open }),

        resetAllData: () => {
            set({
                currentUserId: '',
                expenses: [],
                groups: [],
                friends: [],
                payments: [],
                activities: [],
                notifications: [],
                isDataLoaded: false,
                activeTab: 'dashboard',
                selectedGroupId: null,
                selectedFriendId: null,
            });
        },
    })
);
