export interface User {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    phone?: string;
    defaultCurrency: string;
}

export interface Friend {
    id: string;
    user: User;
    balance: number;
    currency: string;
    addedAt: string;
}

export interface GroupMember {
    userId: string;
    name: string;
    email: string;
    avatar?: string;
    defaultSplit?: number;
}

export interface Group {
    id: string;
    name: string;
    type: 'home' | 'trip' | 'couple' | 'other';
    members: GroupMember[];
    createdAt: string;
    updatedAt: string;
    simplifyDebts: boolean;
    coverImage?: string;
    category?: string;
}

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares' | 'lend';

export interface SplitDetail {
    userId: string;
    amount: number;
    percentage?: number;
    shares?: number;
    isPayer: boolean;
}

export interface ExpenseItem {
    id: string;
    name: string;
    amount: number;
    assignedTo: string[];
}

export type ExpenseCategory =
    | 'general'
    | 'food'
    | 'groceries'
    | 'transportation'
    | 'entertainment'
    | 'utilities'
    | 'rent'
    | 'household'
    | 'travel'
    | 'shopping'
    | 'health'
    | 'education'
    | 'gifts'
    | 'sports'
    | 'clothing'
    | 'electronics'
    | 'insurance'
    | 'taxes'
    | 'other'
    | 'lend';

export interface Expense {
    id: string;
    description: string;
    amount: number;
    currency: string;
    category: ExpenseCategory;
    paidBy: string;
    splitType: SplitType;
    splits: SplitDetail[];
    groupId?: string;
    date: string;
    createdAt: string;
    updatedAt: string;
    notes?: string;
    receiptUrl?: string;
    isRecurring: boolean;
    recurringFrequency?: 'weekly' | 'monthly' | 'yearly';
    items?: ExpenseItem[];
}

export interface Payment {
    id: string;
    fromUserId: string;
    toUserId: string;
    amount: number;
    currency: string;
    groupId?: string;
    date: string;
    createdAt: string;
    method?: 'cash' | 'venmo' | 'paypal' | 'bank' | 'other';
    notes?: string;
}

export interface Activity {
    id: string;
    type: 'expense_added' | 'expense_updated' | 'expense_deleted' | 'payment' | 'group_created' | 'friend_added' | 'settle_up';
    description: string;
    amount?: number;
    currency?: string;
    userId: string;
    groupId?: string;
    relatedId?: string;
    createdAt: string;
}

export interface DebtSimplification {
    from: string;
    to: string;
    amount: number;
    currency: string;
}

export interface Notification {
    id: string;
    type: 'expense' | 'payment' | 'reminder' | 'group' | 'friend';
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
    relatedId?: string;
}

export interface CurrencyRate {
    code: string;
    name: string;
    symbol: string;
    rate: number; // relative to USD
}

export interface ChartData {
    label: string;
    value: number;
    color?: string;
}

export interface MonthlySpending {
    month: string;
    amount: number;
    category?: string;
}
