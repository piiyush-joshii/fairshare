'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { CURRENCIES } from '@/lib/constants';
import { User, Globe, Bell as BellIcon, Shield, Crown, Moon, Sun, Palette, Download, Trash2, LogOut } from 'lucide-react';

export default function SettingsPage() {
    const { user, logout } = useAuthStore();
    const [name, setName] = useState(user?.name || 'You');
    const [email, setEmail] = useState(user?.email || 'you@example.com');
    const [phone, setPhone] = useState('');
    const [defaultCurrency, setDefaultCurrency] = useState('INR');
    const [darkMode, setDarkMode] = useState(true);
    const [emailNotifs, setEmailNotifs] = useState(true);
    const [pushNotifs, setPushNotifs] = useState(true);
    const [reminderFrequency, setReminderFrequency] = useState('weekly');

    return (
        <div className="settings">
            <div className="settings__header">
                <h1>Settings</h1>
                <p>Manage your account preferences</p>
            </div>

            <div className="settings__grid">
                {/* Profile Section */}
                <div className="settings__section">
                    <div className="settings__section-header">
                        <User size={20} />
                        <h2>Profile</h2>
                    </div>
                    <div className="settings__form">
                        <div className="form-group">
                            <label>Display Name</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" />
                        </div>
                        <div className="form-group">
                            <label>Profile Photo</label>
                            <div className="settings__avatar-upload">
                                <div className="settings__avatar">Y</div>
                                <button className="btn btn--secondary btn--sm">Change Photo</button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Preferences */}
                <div className="settings__section">
                    <div className="settings__section-header">
                        <Globe size={20} />
                        <h2>Preferences</h2>
                    </div>
                    <div className="settings__form">
                        <div className="form-group">
                            <label>Default Currency</label>
                            <select value={defaultCurrency} onChange={e => setDefaultCurrency(e.target.value)}>
                                {CURRENCIES.map(c => (
                                    <option key={c.code} value={c.code}>{c.symbol} {c.name} ({c.code})</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="settings__toggle-label">
                                <div className="settings__toggle-info">
                                    {darkMode ? <Moon size={16} /> : <Sun size={16} />}
                                    <span>Dark Mode</span>
                                </div>
                                <button
                                    className={`toggle ${darkMode ? 'toggle--on' : ''}`}
                                    onClick={() => setDarkMode(!darkMode)}
                                    role="switch"
                                    aria-checked={darkMode}
                                >
                                    <span className="toggle__handle" />
                                </button>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Notifications */}
                <div className="settings__section">
                    <div className="settings__section-header">
                        <BellIcon size={20} />
                        <h2>Notifications</h2>
                    </div>
                    <div className="settings__form">
                        <div className="form-group">
                            <label className="settings__toggle-label">
                                <span>Email Notifications</span>
                                <button
                                    className={`toggle ${emailNotifs ? 'toggle--on' : ''}`}
                                    onClick={() => setEmailNotifs(!emailNotifs)}
                                    role="switch"
                                    aria-checked={emailNotifs}
                                >
                                    <span className="toggle__handle" />
                                </button>
                            </label>
                        </div>
                        <div className="form-group">
                            <label className="settings__toggle-label">
                                <span>Push Notifications</span>
                                <button
                                    className={`toggle ${pushNotifs ? 'toggle--on' : ''}`}
                                    onClick={() => setPushNotifs(!pushNotifs)}
                                    role="switch"
                                    aria-checked={pushNotifs}
                                >
                                    <span className="toggle__handle" />
                                </button>
                            </label>
                        </div>
                        <div className="form-group">
                            <label>Reminder Frequency</label>
                            <select value={reminderFrequency} onChange={e => setReminderFrequency(e.target.value)}>
                                <option value="daily">Daily</option>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="never">Never</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Data & Privacy */}
                <div className="settings__section">
                    <div className="settings__section-header">
                        <Shield size={20} />
                        <h2>Data & Privacy</h2>
                    </div>
                    <div className="settings__form">
                        <button className="btn btn--secondary">
                            <Download size={16} /> Export All Data
                        </button>
                        <button className="btn btn--danger">
                            <Trash2 size={16} /> Delete Account
                        </button>
                    </div>
                </div>
            </div>

            <div className="settings__footer">
                <button className="btn btn--danger" onClick={logout} style={{ marginRight: 'auto' }}>
                    <LogOut size={16} /> Sign Out
                </button>
                <button className="btn btn--primary">Save Changes</button>
            </div>
        </div>
    );
}
