export interface AuthUser {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    provider: 'google' | 'email' | 'admin';
    createdAt: string;
}

export const ADMIN_CREDENTIALS = {
    email: 'admin@fairshare.com',
    password: 'admin123',
};

export const ADMIN_USER: AuthUser = {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@fairshare.com',
    provider: 'admin',
    createdAt: new Date().toISOString(),
};
