import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { AuthUser } from '@/lib/auth';

interface AuthState {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    initialized: boolean;

    initialize: () => Promise<void>;
    loginWithEmail: (email: string, password: string) => Promise<boolean>;
    loginWithGoogle: () => Promise<void>;
    signUpWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
    loginAsDemo: () => Promise<boolean>;
    logout: () => Promise<void>;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
    (set, get) => ({
        user: null,
        isAuthenticated: false,
        isLoading: true,
        error: null,
        initialized: false,

        initialize: async () => {
            if (get().initialized) return;
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.user) {
                    // Get profile info
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', session.user.id)
                        .single();

                    const user: AuthUser = {
                        id: session.user.id,
                        name: profile?.name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User',
                        email: session.user.email || '',
                        provider: session.user.app_metadata?.provider === 'google' ? 'google' : 'email',
                        createdAt: session.user.created_at,
                    };
                    set({ user, isAuthenticated: true, isLoading: false, initialized: true });
                } else {
                    set({ user: null, isAuthenticated: false, isLoading: false, initialized: true });
                }
            } catch {
                set({ user: null, isAuthenticated: false, isLoading: false, initialized: true });
            }

            // Listen for auth changes
            supabase.auth.onAuthStateChange(async (event, session) => {
                if (event === 'SIGNED_IN' && session?.user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', session.user.id)
                        .single();

                    const user: AuthUser = {
                        id: session.user.id,
                        name: profile?.name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'User',
                        email: session.user.email || '',
                        provider: session.user.app_metadata?.provider === 'google' ? 'google' : 'email',
                        createdAt: session.user.created_at,
                    };
                    set({ user, isAuthenticated: true, isLoading: false });
                } else if (event === 'SIGNED_OUT') {
                    set({ user: null, isAuthenticated: false, isLoading: false });
                }
            });
        },

        loginWithEmail: async (email: string, password: string) => {
            set({ isLoading: true, error: null });
            try {
                const { data, error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) {
                    set({ error: error.message, isLoading: false });
                    return false;
                }

                if (data.user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', data.user.id)
                        .single();

                    const user: AuthUser = {
                        id: data.user.id,
                        name: profile?.name || data.user.user_metadata?.name || email.split('@')[0],
                        email: data.user.email || email,
                        provider: 'email',
                        createdAt: data.user.created_at,
                    };
                    set({ user, isAuthenticated: true, isLoading: false });
                    return true;
                }
                set({ error: 'Login failed', isLoading: false });
                return false;
            } catch (err: any) {
                set({ error: err.message || 'Login failed', isLoading: false });
                return false;
            }
        },

        loginWithGoogle: async () => {
            set({ isLoading: true, error: null });
            try {
                const { error } = await supabase.auth.signInWithOAuth({
                    provider: 'google',
                    options: {
                        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
                    },
                });
                if (error) {
                    set({ error: error.message, isLoading: false });
                }
            } catch (err: any) {
                set({ error: err.message || 'Google login failed', isLoading: false });
            }
        },

        signUpWithEmail: async (name: string, email: string, password: string) => {
            set({ isLoading: true, error: null });
            try {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { name },
                    },
                });
                if (error) {
                    set({ error: error.message, isLoading: false });
                    return false;
                }

                if (data.user) {
                    // Profile is auto-created by trigger, but let's ensure it
                    const { data: existingProfile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', data.user.id)
                        .single();

                    if (!existingProfile) {
                        await supabase.from('profiles').insert({
                            id: data.user.id,
                            name,
                            email,
                        });
                    }

                    const user: AuthUser = {
                        id: data.user.id,
                        name,
                        email,
                        provider: 'email',
                        createdAt: data.user.created_at,
                    };
                    set({ user, isAuthenticated: true, isLoading: false });
                    return true;
                }

                // If email confirmation is required
                if (data.session === null && data.user === null) {
                    set({ error: 'Please check your email to confirm your account', isLoading: false });
                    return false;
                }

                set({ isLoading: false });
                return true;
            } catch (err: any) {
                set({ error: err.message || 'Signup failed', isLoading: false });
                return false;
            }
        },

        loginAsDemo: async () => {
            set({ isLoading: true, error: null });
            try {
                // Try to sign in to existing demo account
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: 'demo@fairshare.app',
                    password: 'demo123456',
                });

                if (error) {
                    // If demo doesn't exist, create it
                    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                        email: 'demo@fairshare.app',
                        password: 'demo123456',
                        options: {
                            data: { name: 'Demo User' },
                        },
                    });

                    if (signUpError) {
                        set({ error: signUpError.message, isLoading: false });
                        return false;
                    }

                    if (signUpData.user) {
                        const user: AuthUser = {
                            id: signUpData.user.id,
                            name: 'Demo User',
                            email: 'demo@fairshare.app',
                            provider: 'email',
                            createdAt: signUpData.user.created_at,
                        };
                        set({ user, isAuthenticated: true, isLoading: false });
                        return true;
                    }
                }

                if (data?.user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', data.user.id)
                        .single();

                    const user: AuthUser = {
                        id: data.user.id,
                        name: profile?.name || 'Demo User',
                        email: 'demo@fairshare.app',
                        provider: 'email',
                        createdAt: data.user.created_at,
                    };
                    set({ user, isAuthenticated: true, isLoading: false });
                    return true;
                }

                set({ error: 'Demo login failed', isLoading: false });
                return false;
            } catch (err: any) {
                set({ error: err.message || 'Demo login failed', isLoading: false });
                return false;
            }
        },

        logout: async () => {
            try {
                await supabase.auth.signOut();
            } catch { }
            set({ user: null, isAuthenticated: false, error: null });
        },

        clearError: () => set({ error: null }),
    })
);
