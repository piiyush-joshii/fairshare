'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { Eye, EyeOff, LogIn, UserPlus, Mail, Lock, User, Sparkles } from 'lucide-react';

export default function LoginPage() {
    const { loginWithEmail, loginWithGoogle, signUpWithEmail, loginAsDemo, error, isLoading, clearError } = useAuthStore();
    const [mode, setMode] = useState<'login' | 'signup'>('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const switchMode = (m: 'login' | 'signup') => {
        setMode(m);
        clearError();
        setName('');
        setEmail('');
        setPassword('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'login') {
            await loginWithEmail(email, password);
        } else {
            await signUpWithEmail(name, email, password);
        }
    };

    const handleDemoLogin = async () => {
        await loginAsDemo();
    };

    return (
        <div className="login-page">
            <div className="login-page__bg">
                <div className="login-page__blob login-page__blob--1" />
                <div className="login-page__blob login-page__blob--2" />
                <div className="login-page__blob login-page__blob--3" />
            </div>

            <div className="login-card">
                {/* Logo */}
                <div className="login-card__logo">
                    <div className="login-card__logo-icon">F</div>
                    <div>
                        <h1>FairShare</h1>
                        <p>Split expenses smartly with AI</p>
                    </div>
                </div>

                {/* AI feature highlight */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.6rem 0.85rem', borderRadius: '8px',
                    background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)',
                    marginBottom: '1.25rem', fontSize: '0.8rem', color: '#a78bfa',
                }}>
                    <Sparkles size={14} />
                    <span>Now with <strong>AI-powered insights</strong> for Pro users</span>
                </div>

                {/* Tab Toggle */}
                <div className="login-card__tabs">
                    <button
                        className={`login-card__tab ${mode === 'login' ? 'login-card__tab--active' : ''}`}
                        onClick={() => switchMode('login')}
                    >
                        <LogIn size={16} /> Sign In
                    </button>
                    <button
                        className={`login-card__tab ${mode === 'signup' ? 'login-card__tab--active' : ''}`}
                        onClick={() => switchMode('signup')}
                    >
                        <UserPlus size={16} /> Sign Up
                    </button>
                </div>

                {error && (
                    <div className="login-card__error">{error}</div>
                )}

                <form onSubmit={handleSubmit} className="login-card__form">
                    {mode === 'signup' && (
                        <div className="login-card__field">
                            <label><User size={14} /> Full Name</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" required autoFocus />
                        </div>
                    )}

                    <div className="login-card__field">
                        <label><Mail size={14} /> Email</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus={mode === 'login'} />
                    </div>

                    <div className="login-card__field">
                        <label><Lock size={14} /> Password</label>
                        <div className="login-card__password-wrap">
                            <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
                            <button type="button" className="login-card__password-toggle" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {mode === 'signup' && (
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                Minimum 6 characters
                            </span>
                        )}
                    </div>

                    <button type="submit" className="login-card__submit" disabled={isLoading}>
                        {isLoading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                    </button>
                </form>

                <div className="login-card__divider"><span>or continue with</span></div>

                <button className="login-card__google" onClick={loginWithGoogle} disabled={isLoading}>
                    <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                    Sign in with Google
                </button>

                <div className="login-card__admin">
                    <button onClick={handleDemoLogin} disabled={isLoading}>
                        🔑 Quick Demo Login
                    </button>
                    <p>Try FairShare without creating an account</p>
                </div>
            </div>
        </div>
    );
}
