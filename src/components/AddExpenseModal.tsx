'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { EXPENSE_CATEGORIES, CURRENCIES, SAMPLE_USERS } from '@/lib/constants';
import { calculateSplits } from '@/lib/utils';
import { X, DollarSign, Users, Calendar, Tag, FileText, Repeat, Camera, Crown } from 'lucide-react';
import type { SplitType } from '@/types';

export default function AddExpenseModal() {
    const { showAddExpense, setShowAddExpense, addExpense, groups, friends, currentUserId } = useAppStore();
    const { user: authUser } = useAuthStore();

    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('general');
    const [currency, setCurrency] = useState('INR');
    const [paidBy, setPaidBy] = useState(currentUserId);
    const [splitType, setSplitType] = useState<SplitType>('equal');
    const [selectedGroup, setSelectedGroup] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');
    const [isRecurring, setIsRecurring] = useState(false);
    const [recurringFrequency, setRecurringFrequency] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
    const [selectedMembers, setSelectedMembers] = useState<string[]>([currentUserId]);
    const [customValues, setCustomValues] = useState<Record<string, number>>({});
    const [activeTab, setActiveTab] = useState<'details' | 'split' | 'receipt'>('details');

    if (!showAddExpense) return null;

    // Get members based on selected group
    const group = groups.find(g => g.id === selectedGroup);
    const currentUserName = authUser?.name || 'You';

    const buildMembers = () => {
        if (group) {
            const members = group.members.map(m => ({
                id: m.userId,
                name: m.userId === currentUserId ? currentUserName : (m.name || 'Unknown'),
            }));
            // Ensure current user is always in the list
            if (!members.find(m => m.id === currentUserId)) {
                members.unshift({ id: currentUserId, name: currentUserName });
            }
            return members;
        }
        return [
            { id: currentUserId, name: currentUserName },
            ...friends.map(f => ({ id: f.user.id, name: f.user.name })),
        ];
    };
    const availableMembers = buildMembers();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        let finalAmount = parseFloat(amount);
        let finalSplitType = splitType;
        let finalMembers = selectedMembers;

        if (category === 'lend') {
            finalAmount = selectedMembers.reduce((sum, id) => id !== paidBy ? sum + (customValues[id] || 0) : sum, 0);
            if (finalAmount <= 0) return;
            finalSplitType = 'exact';
            finalMembers = Array.from(new Set([...selectedMembers, paidBy]));
        }

        if (!description || !finalAmount) return;

        const splits = calculateSplits(finalAmount, finalSplitType, finalMembers, paidBy, customValues);

        addExpense({
            description,
            amount: finalAmount,
            currency,
            category: category as any,
            paidBy,
            splitType: finalSplitType,
            splits,
            groupId: selectedGroup || undefined,
            date,
            notes: notes || undefined,
            isRecurring,
            recurringFrequency: isRecurring ? recurringFrequency : undefined,
        });

        setShowAddExpense(false);
        resetForm();
    };

    const resetForm = () => {
        setDescription('');
        setAmount('');
        setCategory('general');
        setPaidBy(currentUserId);
        setSplitType('equal');
        setSelectedGroup('');
        setDate(new Date().toISOString().split('T')[0]);
        setNotes('');
        setIsRecurring(false);
        setSelectedMembers([currentUserId]);
        setCustomValues({});
    };

    const toggleMember = (id: string) => {
        setSelectedMembers(prev =>
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    return (
        <div className="modal-overlay" onClick={() => setShowAddExpense(false)}>
            <div className="modal modal--lg" onClick={e => e.stopPropagation()}>
                <div className="modal__header">
                    <h2>Add an expense</h2>
                    <button className="modal__close" onClick={() => setShowAddExpense(false)}>
                        <X size={20} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="modal__tabs">
                    <button
                        className={`modal__tab ${activeTab === 'details' ? 'modal__tab--active' : ''}`}
                        onClick={() => setActiveTab('details')}
                    >
                        <FileText size={16} /> Details
                    </button>
                    {category !== 'lend' && (
                        <button
                            className={`modal__tab ${activeTab === 'split' ? 'modal__tab--active' : ''}`}
                            onClick={() => setActiveTab('split')}
                        >
                            <Users size={16} /> Split
                        </button>
                    )}
                    <button
                        className={`modal__tab ${activeTab === 'receipt' ? 'modal__tab--active' : ''}`}
                        onClick={() => setActiveTab('receipt')}
                    >
                        <Camera size={16} /> Receipt
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal__body">
                    {activeTab === 'details' && (
                        <div className="form-grid">
                            {/* Group Selection */}
                            <div className="form-group form-group--full">
                                <label><Users size={14} /> Group (optional)</label>
                                <select
                                    value={selectedGroup}
                                    onChange={e => {
                                        setSelectedGroup(e.target.value);
                                        const grp = groups.find(g => g.id === e.target.value);
                                        if (grp) {
                                            setSelectedMembers(grp.members.map(m => m.userId));
                                        }
                                    }}
                                >
                                    <option value="">No group (individual)</option>
                                    {groups.map(g => (
                                        <option key={g.id} value={g.id}>{g.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Description */}
                            <div className="form-group form-group--full">
                                <label><FileText size={14} /> Description</label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="e.g., Dinner, Rent, Groceries..."
                                    required
                                    autoFocus
                                />
                            </div>

                            {/* Amount & Currency */}
                            <div className="form-group">
                                <label><DollarSign size={14} /> {category === 'lend' ? 'Total Lent' : 'Amount'}</label>
                                <input
                                    type="number"
                                    value={category === 'lend' ? Object.values(customValues).reduce((a, b) => a + (b || 0), 0).toString() : amount}
                                    onChange={e => { if (category !== 'lend') setAmount(e.target.value); }}
                                    placeholder="0.00"
                                    step="0.01"
                                    min="0"
                                    required={category !== 'lend'}
                                    disabled={category === 'lend'}
                                />
                            </div>
                            <div className="form-group">
                                <label>💱 Currency</label>
                                <select value={currency} onChange={e => setCurrency(e.target.value)}>
                                    {CURRENCIES.map(c => (
                                        <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Category */}
                            <div className="form-group">
                                <label><Tag size={14} /> Category</label>
                                <select value={category} onChange={e => {
                                    setCategory(e.target.value);
                                    if (e.target.value === 'lend') setActiveTab('details');
                                }}>
                                    {EXPENSE_CATEGORIES.map(c => (
                                        <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Date */}
                            <div className="form-group">
                                <label><Calendar size={14} /> Date</label>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={e => setDate(e.target.value)}
                                />
                            </div>

                            {/* Paid By */}
                            <div className="form-group form-group--full">
                                <label>💳 {category === 'lend' ? 'Lend by' : 'Paid by'}</label>
                                <select value={paidBy} onChange={e => setPaidBy(e.target.value)}>
                                    {availableMembers.map(m => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Lend to whom? */}
                            {category === 'lend' && (
                                <div className="form-group form-group--full split-members" style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                                    <h4>Lend to whom?</h4>
                                    {availableMembers.filter(m => m.id !== paidBy).map(member => (
                                        <div key={member.id} className="split-member">
                                            <label className="checkbox-label">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedMembers.includes(member.id)}
                                                    onChange={() => toggleMember(member.id)}
                                                />
                                                <span className="split-member__avatar" style={{
                                                    backgroundColor: `hsl(${member.name.length * 40}, 70%, 60%)`
                                                }}>
                                                    {member.name[0]}
                                                </span>
                                                <span>{member.name}</span>
                                            </label>

                                            {selectedMembers.includes(member.id) && (
                                                <div className="split-member__input">
                                                    <input
                                                        type="number"
                                                        value={customValues[member.id] || ''}
                                                        onChange={e => setCustomValues(prev => ({
                                                            ...prev,
                                                            [member.id]: parseFloat(e.target.value) || 0,
                                                        }))}
                                                        placeholder="0.00"
                                                        step="0.01"
                                                        min="0"
                                                    />
                                                    <span className="split-member__unit">{currency}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Notes */}
                            <div className="form-group form-group--full">
                                <label><FileText size={14} /> Notes (optional)</label>
                                <textarea
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="Add any notes..."
                                    rows={2}
                                />
                            </div>

                            {/* Recurring */}
                            <div className="form-group form-group--full">
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={isRecurring}
                                        onChange={e => setIsRecurring(e.target.checked)}
                                    />
                                    <Repeat size={14} />
                                    Recurring expense
                                </label>
                                {isRecurring && (
                                    <select
                                        value={recurringFrequency}
                                        onChange={e => setRecurringFrequency(e.target.value as any)}
                                        style={{ marginTop: '0.5rem' }}
                                    >
                                        <option value="weekly">Weekly</option>
                                        <option value="monthly">Monthly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'split' && (
                        <div className="split-section">
                            {/* Split Type */}
                            <div className="split-type-selector">
                                {(['equal', 'exact', 'percentage', 'shares', 'lend'] as SplitType[]).map(type => (
                                    <button
                                        key={type}
                                        type="button"
                                        className={`split-type-btn ${splitType === type ? 'split-type-btn--active' : ''}`}
                                        onClick={() => setSplitType(type)}
                                    >
                                        {type === 'equal' && '⚖️'}
                                        {type === 'exact' && '💰'}
                                        {type === 'percentage' && '📊'}
                                        {type === 'shares' && '📐'}
                                        {type === 'lend' && '🤝'}
                                        <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                                    </button>
                                ))}
                            </div>

                            {/* Member Selection */}
                            <div className="split-members">
                                <h4>Split between:</h4>
                                {availableMembers.map(member => (
                                    <div key={member.id} className="split-member">
                                        <label className="checkbox-label">
                                            <input
                                                type="checkbox"
                                                checked={selectedMembers.includes(member.id)}
                                                onChange={() => toggleMember(member.id)}
                                            />
                                            <span className="split-member__avatar" style={{
                                                backgroundColor: `hsl(${member.name.length * 40}, 70%, 60%)`
                                            }}>
                                                {member.name[0]}
                                            </span>
                                            <span>{member.name}</span>
                                        </label>

                                        {splitType !== 'equal' && selectedMembers.includes(member.id) && (
                                            <div className="split-member__input">
                                                <input
                                                    type="number"
                                                    value={customValues[member.id] || ''}
                                                    onChange={e => setCustomValues(prev => ({
                                                        ...prev,
                                                        [member.id]: parseFloat(e.target.value) || 0,
                                                    }))}
                                                    placeholder={
                                                        splitType === 'exact' || splitType === 'lend' ? '0.00' :
                                                            splitType === 'percentage' ? '0%' :
                                                                '1'
                                                    }
                                                    step={splitType === 'shares' ? '1' : '0.01'}
                                                    min="0"
                                                />
                                                <span className="split-member__unit">
                                                    {splitType === 'percentage' ? '%' : splitType === 'shares' ? 'shares' : currency}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {splitType === 'equal' && amount && (
                                    <div className="split-preview">
                                        <p>
                                            {selectedMembers.length > 0
                                                ? `Each person pays: ${(parseFloat(amount) / selectedMembers.length).toFixed(2)} ${currency}`
                                                : 'Select members to split with'}
                                        </p>
                                    </div>
                                )}
                                {splitType === 'lend' && amount && (
                                    <div className="split-preview">
                                        <p style={{ marginBottom: '0.25rem' }}>
                                            {selectedMembers.length > 0
                                                ? `The total ${parseFloat(amount).toFixed(2)} ${currency} will be split equally: ${(parseFloat(amount) / selectedMembers.length).toFixed(2)} ${currency} per person.`
                                                : 'Select members to split with'}
                                        </p>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            Enter how much each person contributed to the pool above.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'receipt' && (
                        <div className="receipt-section">
                            <div className="receipt-upload">
                                <div className="receipt-upload__dropzone">
                                    <Camera size={48} />
                                    <h3>Scan Receipt</h3>
                                    <p>Upload a photo of your receipt to automatically extract items and amounts</p>
                                    <label className="btn btn--secondary">
                                        <Camera size={16} />
                                        Choose Photo
                                        <input type="file" accept="image/*" hidden />
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="modal__footer">
                        <button type="button" className="btn btn--ghost" onClick={() => setShowAddExpense(false)}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn--primary" disabled={!description || (category !== 'lend' && !amount) || (category === 'lend' && Object.values(customValues).reduce((a, b) => a + b, 0) <= 0)}>
                            Save Expense
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
