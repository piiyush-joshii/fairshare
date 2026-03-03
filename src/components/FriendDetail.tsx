'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, getUserName, getCategoryInfo, formatDate } from '@/lib/utils';
import { Plus, Send, X } from 'lucide-react';

export default function FriendDetail() {
    const {
        selectedFriendId,
        friends,
        expenses,
        payments,
        currentUserId,
        setShowAddExpense,
        setShowSettleUp,
        deleteExpense,
    } = useAppStore();

    const friend = friends.find(f => f.id === selectedFriendId);
    if (!friend) return <div className="empty-state"><h3>Select a friend</h3></div>;

    // Get expenses involving this friend
    const friendExpenses = expenses
        .filter(e =>
            e.splits.some(s => s.userId === friend.user.id) &&
            e.splits.some(s => s.userId === currentUserId)
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const friendPayments = payments.filter(p =>
        (p.fromUserId === friend.user.id && p.toUserId === currentUserId) ||
        (p.fromUserId === currentUserId && p.toUserId === friend.user.id)
    );

    return (
        <div className="friend-detail">
            {/* Header */}
            <div className="friend-detail__header">
                <div className="friend-detail__info">
                    <div className="friend-detail__avatar" style={{
                        backgroundColor: `hsl(${friend.user.name.length * 40}, 70%, 60%)`
                    }}>
                        {friend.user.name[0]}
                    </div>
                    <div>
                        <h1>{friend.user.name}</h1>
                        <p>{friend.user.email}</p>
                    </div>
                </div>
                <div className="friend-detail__balance-card">
                    {friend.balance > 0 ? (
                        <div className="friend-detail__balance friend-detail__balance--positive">
                            <span>owes you</span>
                            <strong>{formatCurrency(friend.balance, friend.currency)}</strong>
                        </div>
                    ) : friend.balance < 0 ? (
                        <div className="friend-detail__balance friend-detail__balance--negative">
                            <span>you owe</span>
                            <strong>{formatCurrency(Math.abs(friend.balance), friend.currency)}</strong>
                        </div>
                    ) : (
                        <div className="friend-detail__balance friend-detail__balance--settled">
                            <span>✅ All settled up!</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Actions */}
            <div className="friend-detail__actions">
                <button className="btn btn--primary" onClick={() => setShowAddExpense(true)}>
                    <Plus size={16} /> Add Expense
                </button>
                <button className="btn btn--secondary" onClick={() => setShowSettleUp(true)}>
                    <Send size={16} /> Settle Up
                </button>
            </div>

            {/* Timeline */}
            <div className="friend-detail__timeline">
                <h2>Transaction History</h2>
                {friendExpenses.length === 0 && friendPayments.length === 0 ? (
                    <div className="empty-state">
                        <span className="empty-state__icon">🤝</span>
                        <h3>No transactions yet</h3>
                        <p>Add an expense to get started</p>
                    </div>
                ) : (
                    <div className="timeline">
                        {friendExpenses.map(expense => {
                            const catInfo = getCategoryInfo(expense.category);
                            const userSplit = expense.splits.find(s => s.userId === currentUserId);
                            const friendSplit = expense.splits.find(s => s.userId === friend.user.id);
                            const isPayer = expense.paidBy === currentUserId;

                            return (
                                <div key={expense.id} className="timeline__item">
                                    <div className="timeline__dot" style={{ backgroundColor: catInfo.color }} />
                                    <div className="timeline__content">
                                        <div className="expense-item">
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
                                                        {friend.user.name.split(' ')[0]} owes you<br />
                                                        <strong>{formatCurrency(friendSplit?.amount || 0, expense.currency)}</strong>
                                                    </span>
                                                ) : (
                                                    <span className="expense-item__borrowed">
                                                        you owe {friend.user.name.split(' ')[0]}<br />
                                                        <strong>{formatCurrency(userSplit?.amount || 0, expense.currency)}</strong>
                                                    </span>
                                                )}
                                            </div>
                                            <button
                                                className="btn btn--ghost btn--icon btn--sm"
                                                onClick={() => deleteExpense(expense.id)}
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {friendPayments.map(payment => (
                            <div key={payment.id} className="timeline__item">
                                <div className="timeline__dot timeline__dot--payment" />
                                <div className="timeline__content">
                                    <div className="payment-item">
                                        <Send size={16} />
                                        <div>
                                            <span className="payment-item__text">
                                                {payment.fromUserId === currentUserId ? 'You' : friend.user.name} paid{' '}
                                                {payment.toUserId === currentUserId ? 'you' : friend.user.name}{' '}
                                                {formatCurrency(payment.amount, payment.currency)}
                                            </span>
                                            <span className="payment-item__date">{formatDate(payment.date)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
