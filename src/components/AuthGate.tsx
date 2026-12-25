
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';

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

      setSession(error ? null : data.session);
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

      if (error) throw error;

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
            Configure VITE_SUPABASE_URL and
            VITE_SUPABASE_ANON_KEY.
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

  const accountName =
    String(
      session.user.user_metadata?.username ??
      session.user.user_metadata?.full_name ??
      session.user.user_metadata?.name ??
      '',
    ) || (session.user.email ?? '').split('@')[0];

  return (
    <div className="netra-authenticated">
      <App
          onLogout={handleSignOut}
          signingOut={signingOut}
          signOutError={signOutError}
          accountEmail={session.user.email ?? ''}
          accountName={accountName}
          accessToken={session.access_token}
      />
    </div>
  );
}
