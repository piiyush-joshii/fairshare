'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { GROUP_TYPES } from '@/lib/constants';
import { X, Plus, Users, UserPlus, Trash2 } from 'lucide-react';

export default function AddGroupModal() {
    const { showAddGroup, setShowAddGroup, addGroup, addFriend, friends, currentUserId } = useAppStore();
    const { user: authUser } = useAuthStore();
    const [name, setName] = useState('');
    const [type, setType] = useState<'home' | 'trip' | 'couple' | 'other'>('other');
    const [selectedMembers, setSelectedMembers] = useState<string[]>([currentUserId]);
    const [simplifyDebts, setSimplifyDebts] = useState(true);

    // For adding new people inline
    const [showAddPerson, setShowAddPerson] = useState(false);
    const [newPersonName, setNewPersonName] = useState('');
    const [newPersonEmail, setNewPersonEmail] = useState('');
    const [inlineMembers, setInlineMembers] = useState<{ id: string; name: string; email: string }[]>([]);

    if (!showAddGroup) return null;

    const existingMembers = [
        { id: currentUserId, name: authUser?.name || 'You', email: authUser?.email || '' },
        ...friends.map(f => ({ id: f.user.id, name: f.user.name, email: f.user.email })),
    ];

    const allMembers = [...existingMembers, ...inlineMembers];

    const toggleMember = (id: string) => {
        if (id === currentUserId) return;
        setSelectedMembers(prev =>
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    const handleAddInlinePerson = () => {
        if (!newPersonName) return;
        const newId = `user-new-${Date.now()}`;
        const newMember = { id: newId, name: newPersonName, email: newPersonEmail || `${newPersonName.toLowerCase().replace(/\s/g, '')}@example.com` };
        setInlineMembers(prev => [...prev, newMember]);
        setSelectedMembers(prev => [...prev, newId]);
        setNewPersonName('');
        setNewPersonEmail('');
        setShowAddPerson(false);
    };

    const removeInlinePerson = (id: string) => {
        setInlineMembers(prev => prev.filter(m => m.id !== id));
        setSelectedMembers(prev => prev.filter(m => m !== id));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;

        // Also add any new inline members as friends
        inlineMembers.forEach(m => {
            if (selectedMembers.includes(m.id)) {
                addFriend({
                    user: {
                        id: m.id,
                        name: m.name,
                        email: m.email,
                        defaultCurrency: 'INR',
                    },
                    balance: 0,
                    currency: 'INR',
                });
            }
        });

        addGroup({
            name,
            type,
            members: selectedMembers.map(id => {
                const member = allMembers.find(m => m.id === id);
                return {
                    userId: id,
                    name: member?.name || 'Unknown',
                    email: member?.email || '',
                };
            }),
            simplifyDebts,
        });

        setShowAddGroup(false);
        resetForm();
    };

    const resetForm = () => {
        setName('');
        setType('other');
        setSelectedMembers([currentUserId]);
        setInlineMembers([]);
        setShowAddPerson(false);
        setNewPersonName('');
        setNewPersonEmail('');
    };

    return (
        <div className="modal-overlay" onClick={() => setShowAddGroup(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
                <div className="modal__header">
                    <h2><Users size={20} /> Create a Group</h2>
                    <button className="modal__close" onClick={() => { setShowAddGroup(false); resetForm(); }}>
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal__body">
                    <div className="form-group">
                        <label>Group Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g., Weekend Trip, Flatmates..."
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label>Group Type</label>
                        <div className="group-type-selector">
                            {GROUP_TYPES.map(gt => (
                                <button
                                    key={gt.value}
                                    type="button"
                                    className={`group-type-btn ${type === gt.value ? 'group-type-btn--active' : ''}`}
                                    onClick={() => setType(gt.value as any)}
                                >
                                    <span>{gt.icon}</span>
                                    <span>{gt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <label style={{ margin: 0 }}>Members ({selectedMembers.length})</label>
                            <button
                                type="button"
                                className="btn btn--ghost btn--sm"
                                onClick={() => setShowAddPerson(!showAddPerson)}
                            >
                                <UserPlus size={14} />
                                Add new person
                            </button>
                        </div>

                        {/* Inline add person */}
                        {showAddPerson && (
                            <div style={{
                                display: 'flex', gap: '0.5rem', marginBottom: '0.75rem',
                                padding: '0.75rem', background: 'var(--bg-tertiary)',
                                borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent)',
                            }}>
                                <input
                                    type="text"
                                    value={newPersonName}
                                    onChange={e => setNewPersonName(e.target.value)}
                                    placeholder="Name"
                                    style={{ flex: 1 }}
                                    autoFocus
                                />
                                <input
                                    type="email"
                                    value={newPersonEmail}
                                    onChange={e => setNewPersonEmail(e.target.value)}
                                    placeholder="Email (optional)"
                                    style={{ flex: 1 }}
                                />
                                <button
                                    type="button"
                                    className="btn btn--primary btn--sm"
                                    onClick={handleAddInlinePerson}
                                    disabled={!newPersonName}
                                >
                                    <Plus size={14} /> Add
                                </button>
                            </div>
                        )}

                        <div className="member-selector">
                            {allMembers.map(member => {
                                const isInline = inlineMembers.some(m => m.id === member.id);
                                return (
                                    <label
                                        key={member.id}
                                        className={`member-option ${selectedMembers.includes(member.id) ? 'member-option--selected' : ''}`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedMembers.includes(member.id)}
                                            onChange={() => toggleMember(member.id)}
                                            disabled={member.id === currentUserId}
                                        />
                                        <span className="member-option__avatar" style={{
                                            backgroundColor: `hsl(${member.name.length * 40}, 70%, 60%)`
                                        }}>
                                            {member.name[0]}
                                        </span>
                                        <div className="member-option__info">
                                            <span>{member.name} {isInline && <span style={{ fontSize: '0.7rem', color: 'var(--accent)' }}>(new)</span>}</span>
                                            <span className="member-option__email">{member.email}</span>
                                        </div>
                                        {isInline && (
                                            <button
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); removeInlinePerson(member.id); }}
                                                style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', padding: '4px' }}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={simplifyDebts}
                                onChange={e => setSimplifyDebts(e.target.checked)}
                            />
                            Simplify group debts
                        </label>
                        <p className="form-hint">Minimize the number of payments needed to settle up</p>
                    </div>

                    <div className="modal__footer">
                        <button type="button" className="btn btn--ghost" onClick={() => { setShowAddGroup(false); resetForm(); }}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn--primary" disabled={!name || selectedMembers.length < 2}>
                            Create Group
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
