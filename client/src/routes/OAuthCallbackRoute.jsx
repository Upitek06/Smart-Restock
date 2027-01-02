import { useEffect } from 'react';
import { useAuth } from '@clerk/clerk-react';

export default function OAuthCallbackRoute({ onNavigate }) {
  const { getToken } = useAuth();

  useEffect(() => {
    async function handleCallback() {
      try {
        // Get the Clerk session token
        const token = await getToken();
        if (!token) {
          console.error('No Clerk token available');
          onNavigate('/login?error=oauth_token_missing');
          return;
        }

        // Send token to backend to create session
        const res = await fetch('/api/auth/clerk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || 'OAuth login gagal');
        }

        // Success - redirect based on user role
        const role = data.user?.role;
        if (role === 'PABRIK') {
          onNavigate('/factory');
        } else if (role === 'TOKO') {
          onNavigate('/seller');
        } else {
          onNavigate('/buyer');
        }
      } catch (err) {
        console.error('OAuth callback error:', err);
        onNavigate(`/login?error=${encodeURIComponent(err.message)}`);
      }
    }

    handleCallback();
  }, [getToken, onNavigate]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <div>Memproses login...</div>
    </div>
  );
}