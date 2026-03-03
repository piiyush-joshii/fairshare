'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, getUserName, getCategoryInfo, formatDate } from '@/lib/utils';
import { TrendingUp, TrendingDown, DollarSign, Users, Plus, ArrowRight, Receipt } from 'lucide-react';

export default function Dashboard() {
    const { expenses, friends, groups, payments, currentUserId, setShowAddExpense, setActiveTab, setSelectedGroupId } = useAppStore();

    // Calculate totals
    let totalOwed = 0; // others owe you
    let totalOwe = 0;  // you owe others

    expenses.forEach(expense => {
        const userSplit = expense.splits.find(s => s.userId === currentUserId);
        if (!userSplit) return;
        if (expense.paidBy === currentUserId) {
            const owedToYou = expense.splits
                .filter(s => s.userId !== currentUserId)
                .reduce((sum, s) => sum + s.amount, 0);
            totalOwed += owedToYou;
        } else {
            totalOwe += userSplit.amount;
        }
    });

    payments.forEach(p => {
        if (p.toUserId === currentUserId) totalOwe -= p.amount;
        if (p.fromUserId === currentUserId) totalOwed -= p.amount;
    });

    totalOwed = Math.max(0, totalOwed);
    totalOwe = Math.max(0, totalOwe);
    const totalBalance = totalOwed - totalOwe;

    const recentExpenses = [...expenses]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);

    const friendsOwingYou = friends.filter(f => f.balance > 0);
    const friendsYouOwe = friends.filter(f => f.balance < 0);

    return (
        <div className="dashboard">
            {/* Header */}
            <div className="dashboard__header">
                <div>
                    <h1 className="dashboard__title">Dashboard</h1>
                    <p className="dashboard__subtitle">Overview of your shared expenses</p>
                </div>
                <button className="btn btn--primary" onClick={() => setShowAddExpense(true)}>
                    <Plus size={18} />
                    Add Expense
                </button>
            </div>

            {/* Summary Cards */}
            <div className="dashboard__cards">
                <div className="card card--balance">
                    <div className="card__icon card__icon--balance">
                        <DollarSign size={24} />
                    </div>
                    <div className="card__content">
                        <span className="card__label">Total Balance</span>
                        <span className={`card__value ${totalBalance >= 0 ? 'card__value--positive' : 'card__value--negative'}`}>
                            {totalBalance >= 0 ? '+' : ''}{formatCurrency(totalBalance)}
                        </span>
                    </div>
                </div>

                <div className="card card--owed">
                    <div className="card__icon card__icon--owed">
                        <TrendingUp size={24} />
                    </div>
                    <div className="card__content">
                        <span className="card__label">You are owed</span>
                        <span className="card__value card__value--positive">
                            {formatCurrency(totalOwed)}
                        </span>
                    </div>
                </div>

                <div className="card card--owe">
                    <div className="card__icon card__icon--owe">
                        <TrendingDown size={24} />
                    </div>
                    <div className="card__content">
                        <span className="card__label">You owe</span>
                        <span className="card__value card__value--negative">
                            {formatCurrency(totalOwe)}
                        </span>
                    </div>
                </div>

                <div className="card card--groups">
                    <div className="card__icon card__icon--groups">
                        <Users size={24} />
                    </div>
                    <div className="card__content">
                        <span className="card__label">Active Groups</span>
                        <span className="card__value">{groups.length}</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="dashboard__grid">
                {/* Recent Expenses */}
                <div className="dashboard__section">
                    <div className="dashboard__section-header">
                        <h2>Recent Expenses</h2>
                        <button className="btn btn--ghost btn--sm" onClick={() => setActiveTab('all-expenses')}>
                            View All <ArrowRight size={14} />
                        </button>
                    </div>
                    <div className="expense-list">
                        {recentExpenses.map(expense => {
                            const catInfo = getCategoryInfo(expense.category);
                            const userSplit = expense.splits.find(s => s.userId === currentUserId);
                            const isPayer = expense.paidBy === currentUserId;

                            return (
                                <div key={expense.id} className="expense-item">
                                    <div className="expense-item__icon" style={{ backgroundColor: catInfo.color + '20', color: catInfo.color }}>
                                        <span>{catInfo.icon}</span>
                                    </div>
                                    <div className="expense-item__details">
                                        <span className="expense-item__name">{expense.description}</span>
                                        <span className="expense-item__meta">
                                            {getUserName(expense.paidBy)} paid {formatCurrency(expense.amount, expense.currency)} · {formatDate(expense.date)}
                                        </span>
                                    </div>
                                    <div className="expense-item__amount">
                                        {isPayer ? (
                                            <span className="expense-item__lent">
                                                you lent<br />
                                                <strong>{formatCurrency(expense.amount - (userSplit?.amount || 0), expense.currency)}</strong>
                                            </span>
                                        ) : (
                                            <span className="expense-item__borrowed">
                                                you borrowed<br />
                                                <strong>{formatCurrency(userSplit?.amount || 0, expense.currency)}</strong>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Balances Summary */}
                <div className="dashboard__section">
                    <div className="dashboard__section-header">
                        <h2>Friend Balances</h2>
                    </div>

                    {friendsOwingYou.length > 0 && (
                        <div className="balance-section">
                            <h3 className="balance-section__title balance-section__title--positive">
                                Friends who owe you
                            </h3>
                            {friendsOwingYou.map(friend => (
                                <div key={friend.id} className="balance-item">
                                    <div className="balance-item__avatar" style={{
                                        backgroundColor: `hsl(${friend.user.name.length * 40}, 70%, 60%)`
                                    }}>
                                        {friend.user.name[0]}
                                    </div>
                                    <span className="balance-item__name">{friend.user.name}</span>
                                    <span className="balance-item__amount balance-item__amount--positive">
                                        {formatCurrency(friend.balance, friend.currency)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {friendsYouOwe.length > 0 && (
                        <div className="balance-section">
                            <h3 className="balance-section__title balance-section__title--negative">
                                Friends you owe
                            </h3>
                            {friendsYouOwe.map(friend => (
                                <div key={friend.id} className="balance-item">
                                    <div className="balance-item__avatar" style={{
                                        backgroundColor: `hsl(${friend.user.name.length * 40}, 70%, 60%)`
                                    }}>
                                        {friend.user.name[0]}
                                    </div>
                                    <span className="balance-item__name">{friend.user.name}</span>
                                    <span className="balance-item__amount balance-item__amount--negative">
                                        {formatCurrency(Math.abs(friend.balance), friend.currency)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Groups Quick View */}
                    <div className="balance-section" style={{ marginTop: '1.5rem' }}>
                        <h3 className="balance-section__title">Your Groups</h3>
                        {groups.map(group => {
                            const groupIcon = group.type === 'home' ? '🏠' : group.type === 'trip' ? '✈️' : group.type === 'couple' ? '❤️' : '📋';
                            return (
                                <button
                                    key={group.id}
                                    className="balance-item balance-item--clickable"
                                    onClick={() => {
                                        setActiveTab('group');
                                        setSelectedGroupId(group.id);
                                    }}
                                >
                                    <span className="balance-item__group-icon">{groupIcon}</span>
                                    <span className="balance-item__name">{group.name}</span>
                                    <span className="balance-item__members">{group.members.length} members</span>
                                    <ArrowRight size={14} className="balance-item__arrow" />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
