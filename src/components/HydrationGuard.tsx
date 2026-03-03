'use client';

import { useEffect, useState } from 'react';

export default function HydrationGuard({ children }: { children: React.ReactNode }) {
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        setHydrated(true);
    }, []);

    if (!hydrated) {
        // Show a loading state that matches the app's dark theme
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100vh',
                background: '#1a1d29',
                color: '#5BC5A7',
                fontFamily: 'Inter, -apple-system, sans-serif',
                flexDirection: 'column',
                gap: '1rem',
            }}>
                <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #5BC5A7, #2D9F83)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 800,
                    fontSize: '1.5rem',
                    animation: 'pulse 1.5s ease-in-out infinite',
                }}>
                    F
                </div>
                <p style={{ color: '#9ca3b8', fontSize: '0.9rem' }}>Loading FairShare...</p>
                <style>{`
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.1); opacity: 0.8; }
          }
        `}</style>
            </div>
        );
    }

    return <>{children}</>;
}
