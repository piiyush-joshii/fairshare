'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { CURRENCIES } from '@/lib/constants';
import { X, UserPlus } from 'lucide-react';

export default function AddFriendModal() {
    const { showAddFriend, setShowAddFriend, addFriend } = useAppStore();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [currency, setCurrency] = useState('INR');

    if (!showAddFriend) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !email) return;

        addFriend({
            user: {
                id: `user-${Date.now()}`,
                name,
                email,
                defaultCurrency: currency,
            },
            balance: 0,
            currency,
        });

        setShowAddFriend(false);
        setName('');
        setEmail('');
    };

    return (
        <div className="modal-overlay" onClick={() => setShowAddFriend(false)}>
            <div className="modal modal--sm" onClick={e => e.stopPropagation()}>
                <div className="modal__header">
                    <h2><UserPlus size={20} /> Add a Friend</h2>
                    <button className="modal__close" onClick={() => setShowAddFriend(false)}>
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal__body">
                    <div className="form-group">
                        <label>Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Friend's name"
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="friend@example.com"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Default Currency</label>
                        <select value={currency} onChange={e => setCurrency(e.target.value)}>
                            {CURRENCIES.map(c => (
                                <option key={c.code} value={c.code}>{c.symbol} {c.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="modal__footer">
                        <button type="button" className="btn btn--ghost" onClick={() => setShowAddFriend(false)}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn--primary" disabled={!name || !email}>
                            <UserPlus size={16} />
                            Add Friend
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
