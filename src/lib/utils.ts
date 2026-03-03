import { Expense, DebtSimplification, SplitDetail } from '@/types';
import { CURRENCIES, EXPENSE_CATEGORIES, SAMPLE_USERS } from './constants';

export function formatCurrency(amount: number, currencyCode: string = 'INR'): string {
    const currency = CURRENCIES.find(c => c.code === currencyCode);
    const symbol = currency?.symbol || '$';
    const absAmount = Math.abs(amount);
    return `${amount < 0 ? '-' : ''}${symbol}${absAmount.toFixed(2)}`;
}

export function convertCurrency(amount: number, fromCode: string, toCode: string): number {
    const fromRate = CURRENCIES.find(c => c.code === fromCode)?.rate || 1;
    const toRate = CURRENCIES.find(c => c.code === toCode)?.rate || 1;
    return (amount / fromRate) * toRate;
}

export function getCategoryInfo(category: string) {
    return EXPENSE_CATEGORIES.find(c => c.value === category) || EXPENSE_CATEGORIES[0];
}

// Global user name registry — components can register names here
const userNameRegistry: Record<string, string> = {};

export function registerUserName(userId: string, name: string) {
    if (userId && name && name !== 'Unknown') {
        userNameRegistry[userId] = name;
    }
}

export function registerUserNames(users: { userId: string; name: string }[]) {
    users.forEach(u => registerUserName(u.userId, u.name));
}

export function getUserName(userId: string): string {
    // 1. Check the user name registry (group members, friends added dynamically)
    if (userNameRegistry[userId]) {
        return userNameRegistry[userId];
    }

    // 2. Check SAMPLE_USERS
    const user = SAMPLE_USERS.find(u => u.id === userId);
    if (user) return user.name;

    // 3. Try to get from app store (dynamic import to avoid circular deps)
    try {
        const { useAppStore } = require('@/store/useAppStore');
        const { useAuthStore } = require('@/store/useAuthStore');
        const state = useAppStore.getState();
        const authState = useAuthStore.getState();

        // Check if it's the current user
        if (authState.user && authState.user.id === userId) {
            return 'You';
        }

        // Check friends
        const friend = state.friends?.find((f: any) => f.user?.id === userId);
        if (friend) return friend.user.name;

        // Check group members
        for (const group of (state.groups || [])) {
            const member = group.members?.find((m: any) => m.userId === userId);
            if (member) return member.name;
        }
    } catch { }

    return 'Unknown';
}

export function getUserInitials(name: string): string {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

export function getAvatarColor(name: string): string {
    const colors = [
        '#EF4444', '#F97316', '#F59E0B', '#10B981', '#06B6D4',
        '#3B82F6', '#6366F1', '#8B5CF6', '#D946EF', '#EC4899',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

export function calculateBalanceForUser(
    userId: string,
    expenses: Expense[],
    payments: { fromUserId: string; toUserId: string; amount: number }[]
): number {
    let balance = 0;

    expenses.forEach(expense => {
        const userSplit = expense.splits.find(s => s.userId === userId);
        if (!userSplit) return;

        if (expense.splitType === 'lend') {
            const contribution = userSplit.shares || 0;
            const net = contribution - userSplit.amount;
            balance += net;
            return;
        }

        if (expense.paidBy === userId) {
            // User paid, others owe them
            const totalOwed = expense.splits
                .filter(s => s.userId !== userId)
                .reduce((sum, s) => sum + s.amount, 0);
            balance += totalOwed;
        } else {
            // User owes the payer
            balance -= userSplit.amount;
        }
    });

    payments.forEach(payment => {
        if (payment.fromUserId === userId) {
            balance += payment.amount;
        }
        if (payment.toUserId === userId) {
            balance -= payment.amount;
        }
    });

    return balance;
}

export function simplifyDebts(
    expenses: Expense[],
    payments: { fromUserId: string; toUserId: string; amount: number; currency: string }[],
    memberIds: string[],
    currency: string = 'INR'
): DebtSimplification[] {
    // Calculate net balance for each member
    const balances: Record<string, number> = {};
    memberIds.forEach(id => { balances[id] = 0; });

    expenses.forEach(expense => {
        if (expense.splitType === 'lend') {
            expense.splits.forEach(split => {
                if (!memberIds.includes(split.userId)) return;
                const contribution = split.shares || 0;
                const net = contribution - split.amount; // >0 means owed, <0 means owes
                const amount = expense.currency !== currency
                    ? convertCurrency(net, expense.currency, currency)
                    : net;
                balances[split.userId] = (balances[split.userId] || 0) + amount;
            });
            return;
        }

        const payer = expense.paidBy;
        expense.splits.forEach(split => {
            if (split.userId === payer) return;
            if (!memberIds.includes(split.userId) || !memberIds.includes(payer)) return;

            const amount = expense.currency !== currency
                ? convertCurrency(split.amount, expense.currency, currency)
                : split.amount;

            balances[payer] = (balances[payer] || 0) + amount;
            balances[split.userId] = (balances[split.userId] || 0) - amount;
        });
    });

    payments.forEach(payment => {
        if (!memberIds.includes(payment.fromUserId) || !memberIds.includes(payment.toUserId)) return;
        const amount = payment.currency !== currency
            ? convertCurrency(payment.amount, payment.currency, currency)
            : payment.amount;
        balances[payment.fromUserId] = (balances[payment.fromUserId] || 0) + amount;
        balances[payment.toUserId] = (balances[payment.toUserId] || 0) - amount;
    });

    // Separate into positive (creditors) and negative (debtors)
    const creditors: { id: string; amount: number }[] = [];
    const debtors: { id: string; amount: number }[] = [];

    Object.entries(balances).forEach(([id, amount]) => {
        if (amount > 0.01) creditors.push({ id, amount });
        else if (amount < -0.01) debtors.push({ id, amount: Math.abs(amount) });
    });

    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    const result: DebtSimplification[] = [];

    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
        const transfer = Math.min(debtors[i].amount, creditors[j].amount);
        if (transfer > 0.01) {
            result.push({
                from: debtors[i].id,
                to: creditors[j].id,
                amount: Math.round(transfer * 100) / 100,
                currency,
            });
        }
        debtors[i].amount -= transfer;
        creditors[j].amount -= transfer;
        if (debtors[i].amount < 0.01) i++;
        if (creditors[j].amount < 0.01) j++;
    }

    return result;
}

export function calculateSplits(
    amount: number,
    splitType: string,
    memberIds: string[],
    payerId: string,
    customValues?: Record<string, number>
): SplitDetail[] {
    const splits: SplitDetail[] = [];

    switch (splitType) {
        case 'equal': {
            const perPerson = Math.round((amount / memberIds.length) * 100) / 100;
            memberIds.forEach(id => {
                splits.push({
                    userId: id,
                    amount: perPerson,
                    isPayer: id === payerId,
                });
            });
            break;
        }
        case 'exact': {
            memberIds.forEach(id => {
                splits.push({
                    userId: id,
                    amount: customValues?.[id] || 0,
                    isPayer: id === payerId,
                });
            });
            break;
        }
        case 'percentage': {
            memberIds.forEach(id => {
                const pct = customValues?.[id] || 0;
                splits.push({
                    userId: id,
                    amount: Math.round((amount * pct / 100) * 100) / 100,
                    percentage: pct,
                    isPayer: id === payerId,
                });
            });
            break;
        }
        case 'shares': {
            const totalShares = memberIds.reduce((sum, id) => sum + (customValues?.[id] || 1), 0);
            memberIds.forEach(id => {
                const shares = customValues?.[id] || 1;
                splits.push({
                    userId: id,
                    amount: Math.round((amount * shares / totalShares) * 100) / 100,
                    shares,
                    isPayer: id === payerId,
                });
            });
            break;
        }
        case 'lend': {
            // Pool/Lend mode: each person contributes a specified amount
            // The total pool is the sum of all contributions
            // The expense (amount) is split equally among all members
            // Each person's share = total / members
            // Net for each = contribution - share
            const equalShare = Math.round((amount / memberIds.length) * 100) / 100;
            memberIds.forEach(id => {
                const contribution = customValues?.[id] || 0;
                splits.push({
                    userId: id,
                    amount: equalShare,
                    shares: contribution, // Store contribution in shares field
                    isPayer: id === payerId,
                });
            });
            break;
        }
    }

    return splits;
}

export function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
}

export function formatFullDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}

export function exportToCSV(expenses: Expense[]): string {
    const headers = ['Date', 'Description', 'Category', 'Amount', 'Currency', 'Paid By', 'Split Type', 'Group'];
    const rows = expenses.map(exp => [
        exp.date,
        `"${exp.description}"`,
        exp.category,
        exp.amount.toFixed(2),
        exp.currency,
        getUserName(exp.paidBy),
        exp.splitType,
        exp.groupId || 'No group',
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function downloadCSV(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export function getMonthlySpending(expenses: Expense[], userId: string): { month: string; amount: number }[] {
    const monthly: Record<string, number> = {};

    expenses.forEach(exp => {
        const date = new Date(exp.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const userSplit = exp.splits.find(s => s.userId === userId);
        if (userSplit) {
            monthly[key] = (monthly[key] || 0) + userSplit.amount;
        }
    });

    return Object.entries(monthly)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, amount]) => ({
            month: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
            amount: Math.round(amount * 100) / 100,
        }));
}

export function getCategorySpending(expenses: Expense[], userId: string): { category: string; amount: number; icon: string; color: string }[] {
    const categoryTotals: Record<string, number> = {};

    expenses.forEach(exp => {
        const userSplit = exp.splits.find(s => s.userId === userId);
        if (userSplit) {
            categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + userSplit.amount;
        }
    });

    return Object.entries(categoryTotals)
        .map(([cat, amount]) => {
            const info = getCategoryInfo(cat);
            return {
                category: info.label,
                amount: Math.round(amount * 100) / 100,
                icon: info.icon,
                color: info.color,
            };
        })
        .sort((a, b) => b.amount - a.amount);
}
