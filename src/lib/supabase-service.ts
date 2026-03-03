import { supabase } from './supabase';
import { Group, Friend, Expense, Payment, Activity, Notification } from '@/types';

// =============================================
// AUTH
// =============================================

export async function signUp(email: string, password: string, name: string) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: { name },
        },
    });
    if (error) throw error;
    return data;
}

export async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });
    if (error) throw error;
    return data;
}

export async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

export async function getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
}

export async function getProfile(userId: string) {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
}

export async function updateProfile(userId: string, updates: { name?: string; avatar_url?: string; default_currency?: string }) {
    const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

// =============================================
// GROUPS
// =============================================

export async function fetchGroups() {
    const { data, error } = await supabase
        .from('groups')
        .select('*')
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function fetchGroupMembers(groupId: string) {
    const { data, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId);
    if (error) throw error;
    return data || [];
}

export async function createGroup(
    group: { name: string; type: string; simplify_debts: boolean; category: string },
    members: { user_id: string; name: string; email: string }[],
    userId: string
) {
    // Create the group
    const { data: groupData, error: groupError } = await supabase
        .from('groups')
        .insert({
            name: group.name,
            type: group.type,
            simplify_debts: group.simplify_debts,
            category: group.category,
            created_by: userId,
        })
        .select()
        .single();

    if (groupError) throw groupError;

    // Add members
    if (members.length > 0) {
        const memberRows = members.map(m => ({
            group_id: groupData.id,
            user_id: m.user_id,
            name: m.name,
            email: m.email,
            added_by: userId,
        }));
        const { error: membersError } = await supabase.from('group_members').insert(memberRows);
        if (membersError) throw membersError;
    }

    // Log activity
    await supabase.from('activities').insert({
        type: 'group_created',
        description: `You created group "${group.name}"`,
        user_id: userId,
        group_id: groupData.id,
    });

    return groupData;
}

export async function deleteGroupFromDB(groupId: string, userId: string) {
    // Get group info before deleting
    const { data: group } = await supabase
        .from('groups')
        .select('name')
        .eq('id', groupId)
        .single();

    // Delete the group (cascades to members, expenses, payments)
    const { error } = await supabase.from('groups').delete().eq('id', groupId);
    if (error) throw error;

    // Log activity
    await supabase.from('activities').insert({
        type: 'group_deleted',
        description: `You deleted group "${group?.name || 'Unknown'}"`,
        user_id: userId,
    });
}

// =============================================
// FRIENDS
// =============================================

export async function fetchFriends(userId: string) {
    const { data, error } = await supabase
        .from('friends')
        .select('*')
        .eq('user_id', userId)
        .order('added_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function addFriendToDB(
    userId: string,
    friend: { friend_name: string; friend_email: string; currency: string }
) {
    const { data, error } = await supabase
        .from('friends')
        .insert({
            user_id: userId,
            friend_name: friend.friend_name,
            friend_email: friend.friend_email,
            currency: friend.currency,
        })
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function removeFriendFromDB(friendId: string, userId: string) {
    // Get friend info
    const { data: friend } = await supabase
        .from('friends')
        .select('friend_name')
        .eq('id', friendId)
        .single();

    const { error } = await supabase.from('friends').delete().eq('id', friendId);
    if (error) throw error;

    // Log activity
    await supabase.from('activities').insert({
        type: 'friend_removed',
        description: `You removed "${friend?.friend_name || 'Unknown'}" from friends`,
        user_id: userId,
    });
}

export async function updateFriendBalance(friendId: string, balance: number) {
    const { error } = await supabase
        .from('friends')
        .update({ balance })
        .eq('id', friendId);
    if (error) throw error;
}

// =============================================
// EXPENSES
// =============================================

export async function fetchExpenses(userId: string) {
    const { data, error } = await supabase
        .from('expenses')
        .select('*, expense_splits(*)')
        .eq('created_by', userId)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function createExpense(
    expense: {
        description: string;
        amount: number;
        currency: string;
        category: string;
        paid_by: string;
        split_type: string;
        group_id?: string;
        date: string;
        notes?: string;
        is_recurring: boolean;
        recurring_frequency?: string;
    },
    splits: { user_id: string; amount: number; percentage?: number; shares?: number; is_payer: boolean }[],
    userId: string
) {
    const { data: expenseData, error: expenseError } = await supabase
        .from('expenses')
        .insert({
            ...expense,
            group_id: expense.group_id || null,
            created_by: userId,
        })
        .select()
        .single();

    if (expenseError) throw expenseError;

    // Add splits
    if (splits.length > 0) {
        const splitRows = splits.map(s => ({
            expense_id: expenseData.id,
            user_id: s.user_id,
            amount: s.amount,
            percentage: s.percentage || null,
            shares: s.shares || null,
            is_payer: s.is_payer,
        }));
        const { error: splitsError } = await supabase.from('expense_splits').insert(splitRows);
        if (splitsError) throw splitsError;
    }

    // Log activity
    await supabase.from('activities').insert({
        type: 'expense_added',
        description: `You added "${expense.description}"`,
        amount: expense.amount,
        currency: expense.currency,
        user_id: userId,
        group_id: expense.group_id || null,
        related_id: expenseData.id,
    });

    return expenseData;
}

export async function deleteExpenseFromDB(expenseId: string, userId: string) {
    const { data: expense } = await supabase
        .from('expenses')
        .select('description, amount, currency, group_id')
        .eq('id', expenseId)
        .single();

    const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
    if (error) throw error;

    await supabase.from('activities').insert({
        type: 'expense_deleted',
        description: `You deleted "${expense?.description || 'Unknown'}"`,
        amount: expense?.amount,
        currency: expense?.currency,
        user_id: userId,
        group_id: expense?.group_id,
        related_id: expenseId,
    });
}

// =============================================
// PAYMENTS
// =============================================

export async function fetchPayments(userId: string) {
    const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('created_by', userId)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function createPayment(
    payment: {
        from_user_id: string;
        to_user_id: string;
        amount: number;
        currency: string;
        group_id?: string;
        date: string;
        method: string;
        notes?: string;
    },
    userId: string
) {
    const { data, error } = await supabase
        .from('payments')
        .insert({
            ...payment,
            group_id: payment.group_id || null,
            created_by: userId,
        })
        .select()
        .single();
    if (error) throw error;

    await supabase.from('activities').insert({
        type: 'payment',
        description: `Payment recorded: ${payment.amount.toFixed(2)}`,
        amount: payment.amount,
        currency: payment.currency,
        user_id: userId,
        group_id: payment.group_id || null,
        related_id: data.id,
    });

    return data;
}

// =============================================
// ACTIVITIES
// =============================================

export async function fetchActivities(userId: string) {
    const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
    if (error) throw error;
    return data || [];
}

// =============================================
// NOTIFICATIONS
// =============================================

export async function fetchNotifications(userId: string) {
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
}

export async function markNotificationReadInDB(notificationId: string) {
    const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);
    if (error) throw error;
}

export async function markAllNotificationsReadInDB(userId: string) {
    const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);
    if (error) throw error;
}
