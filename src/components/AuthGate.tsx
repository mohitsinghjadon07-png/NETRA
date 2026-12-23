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
    setSigningOut(true);
    await supabase.auth.signOut();
    setSession(null);
    setSigningOut(false);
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

      <button
        className="netra-signout"
        onClick={handleSignOut}
        disabled={signingOut}
        title="Sign out"
        type="button"
      >
        <LogOut size={15} />
        {signingOut ? 'Signing out...' : 'Sign out'}
      </button>
    </div>
  );
}
