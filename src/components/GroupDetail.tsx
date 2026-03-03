'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, getUserName, getCategoryInfo, formatDate, simplifyDebts, registerUserNames } from '@/lib/utils';
import { Plus, Settings, Users, ArrowRight, Zap, X } from 'lucide-react';

export default function GroupDetail() {
    const {
        selectedGroupId,
        groups,
        expenses,
        payments,
        currentUserId,
        setShowAddExpense,
        deleteExpense,
    } = useAppStore();

    const group = groups.find(g => g.id === selectedGroupId);
    if (!group) return <div className="empty-state"><h3>Select a group</h3></div>;

    // Register all group member names so getUserName can resolve them
    registerUserNames(group.members.map(m => ({ userId: m.userId, name: m.userId === currentUserId ? 'You' : m.name })));

    const groupExpenses = expenses
        .filter(e => e.groupId === group.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const groupPayments = payments.filter(p => p.groupId === group.id);

    const memberIds = group.members.map(m => m.userId);
    const debts = simplifyDebts(groupExpenses, groupPayments, memberIds, 'INR');

    // Group totals
    const totalSpent = groupExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Per-member spending
    const memberSpending: Record<string, number> = {};
    group.members.forEach(m => { memberSpending[m.userId] = 0; });
    groupExpenses.forEach(exp => {
        exp.splits.forEach(split => {
            if (memberSpending[split.userId] !== undefined) {
                memberSpending[split.userId] += split.amount;
            }
        });
    });

    const groupIcon = group.type === 'home' ? '🏠' : group.type === 'trip' ? '✈️' : group.type === 'couple' ? '❤️' : '📋';

    return (
        <div className="group-detail">
            {/* Header */}
            <div className="group-detail__header">
                <div className="group-detail__info">
                    <span className="group-detail__icon">{groupIcon}</span>
                    <div>
                        <h1>{group.name}</h1>
                        <p>{group.members.length} members · Created {formatDate(group.createdAt)}</p>
                    </div>
                </div>
                <div className="group-detail__actions">
                    <button className="btn btn--primary" onClick={() => setShowAddExpense(true)}>
                        <Plus size={16} /> Add Expense
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="group-detail__stats">
                <div className="stat-card">
                    <span className="stat-card__label">Total Spent</span>
                    <span className="stat-card__value">{formatCurrency(totalSpent)}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Expenses</span>
                    <span className="stat-card__value">{groupExpenses.length}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Members</span>
                    <span className="stat-card__value">{group.members.length}</span>
                </div>
                <div className="stat-card">
                    <span className="stat-card__label">Avg per person</span>
                    <span className="stat-card__value">{formatCurrency(totalSpent / group.members.length)}</span>
                </div>
            </div>

            <div className="group-detail__grid">
                {/* Simplified Debts */}
                <div className="group-detail__section">
                    <div className="group-detail__section-header">
                        <h2><Zap size={18} /> Simplified Debts</h2>
                        {group.simplifyDebts && <span className="badge badge--pro">Simplify ON</span>}
                    </div>
                    {debts.length === 0 ? (
                        <div className="empty-state empty-state--sm">
                            <p>✅ All settled up!</p>
                        </div>
                    ) : (
                        <div className="debt-list">
                            {debts.map((debt, i) => (
                                <div key={i} className="debt-item">
                                    <div className="debt-item__from">
                                        <span className="debt-item__avatar" style={{
                                            backgroundColor: `hsl(${getUserName(debt.from).length * 40}, 70%, 60%)`
                                        }}>
                                            {getUserName(debt.from)[0]}
                                        </span>
                                        <span>{getUserName(debt.from)}</span>
                                    </div>
                                    <div className="debt-item__arrow">
                                        <ArrowRight size={16} />
                                        <span className="debt-item__amount">{formatCurrency(debt.amount, debt.currency)}</span>
                                    </div>
                                    <div className="debt-item__to">
                                        <span className="debt-item__avatar" style={{
                                            backgroundColor: `hsl(${getUserName(debt.to).length * 40}, 70%, 60%)`
                                        }}>
                                            {getUserName(debt.to)[0]}
                                        </span>
                                        <span>{getUserName(debt.to)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Members */}
                <div className="group-detail__section">
                    <div className="group-detail__section-header">
                        <h2><Users size={18} /> Members</h2>
                    </div>
                    <div className="member-list">
                        {group.members.map(member => {
                            const displayName = member.userId === currentUserId ? 'You' : member.name;
                            return (
                                <div key={member.userId} className="member-item">
                                    <div className="member-item__avatar" style={{
                                        backgroundColor: `hsl(${displayName.length * 40}, 70%, 60%)`
                                    }}>
                                        {displayName[0]}
                                    </div>
                                    <div className="member-item__info">
                                        <span className="member-item__name">{displayName}</span>
                                        <span className="member-item__email">{member.email}</span>
                                    </div>
                                    <span className="member-item__spent">
                                        {formatCurrency(memberSpending[member.userId] || 0)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Expenses */}
            <div className="group-detail__section group-detail__section--full">
                <div className="group-detail__section-header">
                    <h2>Expenses</h2>
                </div>
                <div className="expense-list">
                    {groupExpenses.length === 0 ? (
                        <div className="empty-state">
                            <span className="empty-state__icon">📋</span>
                            <h3>No expenses yet</h3>
                            <p>Add your first expense to this group</p>
                        </div>
                    ) : (
                        groupExpenses.map(expense => {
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
                                        ) : userSplit ? (
                                            <span className="expense-item__borrowed">
                                                you borrowed<br />
                                                <strong>{formatCurrency(userSplit.amount, expense.currency)}</strong>
                                            </span>
                                        ) : null}
                                    </div>
                                    <button
                                        className="btn btn--ghost btn--icon btn--sm"
                                        onClick={() => deleteExpense(expense.id)}
                                        aria-label="Delete"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
