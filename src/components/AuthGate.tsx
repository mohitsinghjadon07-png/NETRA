
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { LogOut } from 'lucide-react';

import App from '../App';
import AuthScreen from './AuthScreen';
import { supabase, supabaseConfigured } from '../lib/supabase';

export default function AuthGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      setSession(nextSession);

      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true);
      }

      if (event === 'SIGNED_OUT') {
        setRecovery(false);
        setSigningOut(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        setSession(null);
      } else {
        setSession(data.session);
      }

      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setSignOutError('');

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setSession(null);
      setRecovery(false);
    } catch (error) {
      setSignOutError(
        error instanceof Error
          ? error.message
          : 'Unable to sign out. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  };

  if (!supabaseConfigured) {
    return (
      <main className="netra-auth auth-config-error">
        <section className="auth-panel">
          <h1>NETRA configuration required</h1>
          <p>
            Add your Supabase URL and publishable/anon key as
            VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
          </p>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="netra-auth auth-loading">
        <div className="auth-loading-mark">NETRA</div>
        <span>SECURELY INITIALIZING SESSION</span>
      </main>
    );
  }

  if (recovery) {
    return (
      <AuthScreen
        recovery
        onRecoveryComplete={() => setRecovery(false)}
      />
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="netra-authenticated">
      <App />

      <div
        style={{
          position: 'fixed',
          top: '12px',
          right: '18px',
          zIndex: 10000,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '6px',
        }}
      >
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          title="Sign out of NETRA"
          aria-label="Sign out of NETRA"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            height: '36px',
            padding: '0 13px',
            border: '1px solid rgba(239, 100, 100, 0.4)',
            borderRadius: '7px',
            background: '#202b38',
            color: '#ff8585',
            fontSize: '11px',
            fontWeight: 650,
            cursor: signingOut ? 'wait' : 'pointer',
            opacity: signingOut ? 0.65 : 1,
          }}
        >
          <LogOut size={15} />
          {signingOut ? 'Signing out...' : 'Logout'}
        </button>

        {signOutError && (
          <span
            role="alert"
            style={{
              maxWidth: '240px',
              padding: '7px 10px',
              borderRadius: '6px',
              background: '#451f27',
              color: '#ffb0b0',
              fontSize: '11px',
            }}
          >
            {signOutError}
          </span>
        )}
      </div>
    </div>
  );
}
