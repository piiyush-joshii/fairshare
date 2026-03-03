'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { CURRENCIES } from '@/lib/constants';
import { formatCurrency, getUserName } from '@/lib/utils';
import { X, Send, CreditCard, Wallet, Building, Banknote } from 'lucide-react';

export default function SettleUpModal() {
    const { showSettleUp, setShowSettleUp, friends, addPayment, currentUserId, groups } = useAppStore();
    const [selectedFriend, setSelectedFriend] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('INR');
    const [method, setMethod] = useState<'cash' | 'venmo' | 'paypal' | 'bank' | 'other'>('cash');
    const [notes, setNotes] = useState('');
    const [selectedGroup, setSelectedGroup] = useState('');
    const [direction, setDirection] = useState<'pay' | 'receive'>('pay');
    const [customName, setCustomName] = useState('');
    const [showAllFriends, setShowAllFriends] = useState(false);

    if (!showSettleUp) return null;

    // Show ALL friends + group members (not just those with balance)
    const allPeople: { id: string; name: string; balance?: number; currency?: string }[] = [];
    const addedIds = new Set<string>();

    // Add all friends
    friends.forEach(f => {
        if (f.user.id !== currentUserId && !addedIds.has(f.user.id)) {
            allPeople.push({ id: f.user.id, name: f.user.name, balance: f.balance, currency: f.currency });
            addedIds.add(f.user.id);
        }
    });

    // Add group members not already in friends
    if (selectedGroup) {
        const group = groups.find(g => g.id === selectedGroup);
        group?.members.forEach(m => {
            if (m.userId !== currentUserId && !addedIds.has(m.userId)) {
                allPeople.push({ id: m.userId, name: m.name });
                addedIds.add(m.userId);
            }
        });
    } else {
        groups.forEach(group => {
            group.members.forEach(m => {
                if (m.userId !== currentUserId && !addedIds.has(m.userId)) {
                    allPeople.push({ id: m.userId, name: m.name });
                    addedIds.add(m.userId);
                }
            });
        });
    }

    const friendsWithBalance = allPeople.filter(f => f.balance && f.balance !== 0);
    const displayList = showAllFriends ? allPeople : (friendsWithBalance.length > 0 ? friendsWithBalance : allPeople);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFriend || !amount) return;

        const fromUser = direction === 'pay' ? currentUserId : selectedFriend;
        const toUser = direction === 'pay' ? selectedFriend : currentUserId;

        addPayment({
            fromUserId: fromUser,
            toUserId: toUser,
            amount: parseFloat(amount),
            currency,
            groupId: selectedGroup || undefined,
            date: new Date().toISOString(),
            method,
            notes: notes || undefined,
        });

        setShowSettleUp(false);
        resetForm();
    };

    const resetForm = () => {
        setSelectedFriend('');
        setAmount('');
        setNotes('');
        setSelectedGroup('');
        setCustomName('');
    };

    const paymentMethods = [
        { value: 'cash', label: 'Cash', icon: <Banknote size={16} /> },
        { value: 'venmo', label: 'Venmo', icon: <Wallet size={16} /> },
        { value: 'paypal', label: 'PayPal', icon: <CreditCard size={16} /> },
        { value: 'bank', label: 'Bank Transfer', icon: <Building size={16} /> },
        { value: 'other', label: 'Other', icon: <Send size={16} /> },
    ];

    return (
        <div className="modal-overlay" onClick={() => setShowSettleUp(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
                <div className="modal__header">
                    <h2>Settle Up / Record Payment</h2>
                    <button className="modal__close" onClick={() => setShowSettleUp(false)}>
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal__body">
                    {/* Direction Toggle */}
                    <div className="settle-direction">
                        <button
                            type="button"
                            className={`settle-direction__btn ${direction === 'pay' ? 'settle-direction__btn--active' : ''}`}
                            onClick={() => setDirection('pay')}
                        >
                            💸 You paid someone
                        </button>
                        <button
                            type="button"
                            className={`settle-direction__btn ${direction === 'receive' ? 'settle-direction__btn--active' : ''}`}
                            onClick={() => setDirection('receive')}
                        >
                            💰 Someone paid you
                        </button>
                    </div>

                    {/* Group filter (optional) */}
                    <div className="form-group">
                        <label>Group (optional - filters people)</label>
                        <select value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)}>
                            <option value="">All people</option>
                            {groups.map(g => (
                                <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Person Selection */}
                    <div className="form-group">
                        <label>
                            {direction === 'pay' ? 'Who did you pay?' : 'Who paid you?'}
                        </label>
                        <div className="settle-friends">
                            {displayList.map(person => (
                                <button
                                    key={person.id}
                                    type="button"
                                    className={`settle-friend ${selectedFriend === person.id ? 'settle-friend--selected' : ''}`}
                                    onClick={() => {
                                        setSelectedFriend(person.id);
                                        if (person.balance && person.balance !== 0) {
                                            setAmount(Math.abs(person.balance).toFixed(2));
                                        }
                                        if (person.currency) {
                                            setCurrency(person.currency);
                                        }
                                    }}
                                >
                                    <div className="settle-friend__avatar" style={{
                                        backgroundColor: `hsl(${person.name.length * 40}, 70%, 60%)`
                                    }}>
                                        {person.name[0]}
                                    </div>
                                    <span className="settle-friend__name">{person.name}</span>
                                    {person.balance && person.balance !== 0 ? (
                                        <span className={`settle-friend__balance ${person.balance > 0 ? 'settle-friend__balance--positive' : 'settle-friend__balance--negative'}`}>
                                            {person.balance > 0 ? 'owes you' : 'you owe'} {formatCurrency(Math.abs(person.balance), person.currency || 'INR')}
                                        </span>
                                    ) : (
                                        <span className="settle-friend__balance" style={{ color: 'var(--text-muted)' }}>settled</span>
                                    )}
                                </button>
                            ))}

                            {!showAllFriends && friendsWithBalance.length > 0 && allPeople.length > friendsWithBalance.length && (
                                <button
                                    type="button"
                                    className="btn btn--ghost btn--sm"
                                    onClick={() => setShowAllFriends(true)}
                                    style={{ alignSelf: 'center', marginTop: '0.5rem' }}
                                >
                                    Show all people ({allPeople.length - friendsWithBalance.length} more)
                                </button>
                            )}

                            {allPeople.length === 0 && (
                                <p className="settle-friends__empty">No friends or group members yet. Add some first!</p>
                            )}
                        </div>
                    </div>

                    {/* Amount & Currency */}
                    <div className="form-row">
                        <div className="form-group">
                            <label>Amount</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                placeholder="0.00"
                                step="0.01"
                                min="0"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Currency</label>
                            <select value={currency} onChange={e => setCurrency(e.target.value)}>
                                {CURRENCIES.map(c => (
                                    <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Payment Method */}
                    <div className="form-group">
                        <label>Payment method</label>
                        <div className="payment-methods">
                            {paymentMethods.map(pm => (
                                <button
                                    key={pm.value}
                                    type="button"
                                    className={`payment-method ${method === pm.value ? 'payment-method--active' : ''}`}
                                    onClick={() => setMethod(pm.value as any)}
                                >
                                    {pm.icon}
                                    <span>{pm.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="form-group">
                        <label>Notes (optional)</label>
                        <input
                            type="text"
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="e.g., Group fund collection, Rent payment..."
                        />
                    </div>

                    <div className="modal__footer">
                        <button type="button" className="btn btn--ghost" onClick={() => setShowSettleUp(false)}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn--primary" disabled={!selectedFriend || !amount}>
                            <Send size={16} />
                            Record Payment
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
