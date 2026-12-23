
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import CardFlip from '@/components/kokonutui/card-flip';
import FlowField from '@/components/kokonutui/flow-field';
import SwitchButton from '@/components/kokonutui/switch-button';

import { supabase, supabaseConfigured } from '@/lib/supabase';
import './auth-screen.css';

type AuthScreenProps = {
  recovery?: boolean;
  onRecoveryComplete?: () => void;
};

type Notice = {
  type: 'error' | 'success' | 'info';
  text: string;
} | null;

export default function AuthScreen({
  recovery = false,
  onRecoveryComplete,
}: AuthScreenProps) {
  const [flipped, setFlipped] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const [username, setUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [registerUsername, setRegisterUsername] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [confirmationPending, setConfirmationPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const notify = (type: NonNullable<Notice>['type'], text: string) => {
    setNotice({ type, text });
  };

  const checkConfiguration = () => {
    if (!supabaseConfigured) {
      notify(
        'error',
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      );
      return false;
    }
    return true;
  };

  const getAuthRedirectUrl = () => {
    return new URL(import.meta.env.BASE_URL, window.location.origin).toString();
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (!checkConfiguration()) return;

    if (!username.trim() || !loginPassword) {
      notify('error', 'Enter your username and password.');
      return;
    }

    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke('netra-auth', {
        body: {
          action: 'login',
          username: username.trim(),
          password: loginPassword,
        },
      });

      if (error || !data?.access_token || !data?.refresh_token) {
        throw new Error(
          data?.error ||
            error?.message ||
            'Invalid credentials or login service unavailable.',
        );
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });

      if (sessionError) throw sessionError;
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'Sign-in failed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (!checkConfiguration()) return;

    const cleanUsername = registerUsername.trim().toLowerCase();
    const cleanEmail = registerEmail.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      notify(
        'error',
        'Username must be 3–24 characters and contain only letters, numbers or underscores.',
      );
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      notify('error', 'Enter a valid faculty email address.');
      return;
    }

    if (registerPassword.length < 8) {
      notify('error', 'Password must contain at least 8 characters.');
      return;
    }

    if (registerPassword !== confirmPassword) {
      notify('error', 'Passwords do not match.');
      return;
    }

    setBusy(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: registerPassword,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
          data: {
            username: cleanUsername,
            role: 'faculty',
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        notify('success', 'Account created and verified.');
        return;
      }

      setConfirmationPending(true);
      notify(
        'success',
        `A confirmation link has been requested for ${cleanEmail}. Open the newest email and click Confirm Email.`,
      );
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'Registration failed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!checkConfiguration()) return;

    const cleanEmail = registerEmail.trim().toLowerCase();

    if (!cleanEmail) {
      notify('error', 'Enter your faculty email address.');
      return;
    }

    setBusy(true);
    setNotice(null);

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });

      if (error) throw error;

      notify(
        'success',
        'A new confirmation email has been requested. Use only the newest link.',
      );
    } catch (error) {
      notify(
        'error',
        error instanceof Error
          ? error.message
          : 'Could not resend the confirmation email.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (!checkConfiguration()) return;

    if (!recoveryEmail.trim()) {
      notify('error', 'Enter your registered faculty email address.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        recoveryEmail.trim().toLowerCase(),
        { redirectTo: getAuthRedirectUrl() },
      );

      if (error) throw error;

      notify(
        'success',
        'If this email is registered, a password-reset link will be sent.',
      );
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'Could not send reset email.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);

    if (newPassword.length < 8) {
      notify('error', 'New password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      notify('error', 'Passwords do not match.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      notify('success', 'Password updated. You can now sign in.');
      setRecoveryMode(false);
      onRecoveryComplete?.();
      await supabase.auth.signOut();
    } catch (error) {
      notify(
        'error',
        error instanceof Error ? error.message : 'Password update failed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const front = (
    <div className="auth-card-face">
      <div className="auth-card-heading">
        <span className="auth-kicker">AUTHORIZED PERSONNEL</span>
        <h2>Faculty sign in</h2>
        <p>Sign in to access the NETRA security console.</p>
      </div>

      <form className="auth-form" onSubmit={handleLogin}>
        <label htmlFor="login-username">Username</label>
        <div className="auth-input-wrap">
          <UserRound size={17} />
          <input
            id="login-username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter your username"
          />
        </div>

        <label htmlFor="login-password">Password</label>
        <div className="auth-input-wrap">
          <LockKeyhole size={17} />
          <input
            id="login-password"
            type={showLoginPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={loginPassword}
            onChange={(event) => setLoginPassword(event.target.value)}
            placeholder="Enter your password"
          />
          <button
            type="button"
            className="auth-eye"
            onClick={() => setShowLoginPassword((value) => !value)}
            aria-label="Toggle password visibility"
          >
            {showLoginPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        <button
          type="button"
          className="auth-forgot"
          onClick={() => {
            setRecoveryMode(true);
            setNotice(null);
          }}
        >
          Forgot password?
        </button>

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
          <ArrowRight size={17} />
        </button>
      </form>

      <div className="auth-switch-line">
        New faculty member?
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setFlipped(true);
          }}
        >
          Create an account
        </button>
      </div>
    </div>
  );

  const back = (
    <div className="auth-card-face auth-register-face">
      <div className="auth-card-heading">
        <span className="auth-kicker">FACULTY REGISTRATION</span>
        <h2>{confirmationPending ? 'Check your email' : 'Create account'}</h2>
        <p>
          {confirmationPending
            ? 'Confirm your email address to activate your NETRA account.'
            : 'Registration is restricted to approved faculty email addresses.'}
        </p>
      </div>

      {confirmationPending ? (
        <div className="auth-form">
          <div className="auth-input-wrap">
            <Mail size={17} />
            <input
              type="email"
              value={registerEmail}
              readOnly
              aria-label="Registered email address"
            />
          </div>

          <p className="auth-confirmation-message">
            We requested a confirmation email. Open the newest message in your
            inbox and click the Confirm Email link. Check Spam or Junk if it
            does not appear.
          </p>

          <button
            className="auth-submit"
            type="button"
            onClick={handleResendConfirmation}
            disabled={busy}
          >
            {busy ? 'Sending...' : 'Resend confirmation email'}
            <Mail size={17} />
          </button>

          <button
            type="button"
            className="auth-secondary"
            onClick={() => {
              setConfirmationPending(false);
              setNotice(null);
            }}
          >
            Back to registration
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSignup}>
          <label htmlFor="register-username">Username</label>
          <div className="auth-input-wrap">
            <UserRound size={17} />
            <input
              id="register-username"
              autoComplete="username"
              value={registerUsername}
              onChange={(event) => setRegisterUsername(event.target.value)}
              placeholder="Choose a username"
            />
          </div>

          <label htmlFor="register-email">Faculty email</label>
          <div className="auth-input-wrap">
            <Mail size={17} />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              value={registerEmail}
              onChange={(event) => setRegisterEmail(event.target.value)}
              placeholder="name@college.edu"
            />
          </div>

          <label htmlFor="register-password">Password</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} />
            <input
              id="register-password"
              type={showRegisterPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={registerPassword}
              onChange={(event) => setRegisterPassword(event.target.value)}
              placeholder="Minimum 8 characters"
            />
            <button
              type="button"
              className="auth-eye"
              onClick={() => setShowRegisterPassword((value) => !value)}
              aria-label="Toggle password visibility"
            >
              {showRegisterPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <label htmlFor="confirm-password">Confirm password</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} />
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter password again"
            />
          </div>

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Creating account...' : 'Create account'}
            <ArrowRight size={17} />
          </button>
        </form>
      )}

      <div className="auth-switch-line">
        Already registered?
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setFlipped(false);
          }}
        >
          Back to sign in
        </button>
      </div>
    </div>
  );

  if (recovery || recoveryMode) {
    return (
      <main className={`netra-auth ${theme === 'light' ? 'auth-light' : ''}`}>
        <FlowField className="auth-flow-field" density={0.85} speed={0.7} />

        <div className="auth-recovery-brand">NETRA</div>

        <div className="auth-top-controls">
          <SwitchButton
            theme={theme}
            onThemeChange={setTheme}
            size="sm"
            showLabel={false}
          />
        </div>

        <section className="auth-panel auth-recovery-panel">
          <div className="auth-card-heading">
            <span className="auth-kicker">NETRA ACCOUNT</span>
            <h2>{recovery ? 'Reset password' : 'Forgot password?'}</h2>
            <p>
              {recovery
                ? 'Choose a new password for your faculty account.'
                : 'Enter your registered faculty email to receive a recovery link.'}
            </p>
          </div>

          {recovery ? (
            <form className="auth-form" onSubmit={handlePasswordUpdate}>
              <label htmlFor="new-password">New password</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={17} />
                <input
                  id="new-password"
                  type={showResetPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowResetPassword((value) => !value)}
                >
                  {showResetPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <label htmlFor="confirm-new-password">Confirm new password</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={17} />
                <input
                  id="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(event) => setConfirmNewPassword(event.target.value)}
                  placeholder="Enter new password again"
                />
              </div>

              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Updating...' : 'Update password'}
                <ArrowRight size={17} />
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleForgotPassword}>
              <label htmlFor="recovery-email">Faculty email</label>
              <div className="auth-input-wrap">
                <Mail size={17} />
                <input
                  id="recovery-email"
                  type="email"
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                  placeholder="Enter registered email"
                />
              </div>

              <button className="auth-submit" type="submit" disabled={busy}>
                {busy ? 'Sending...' : 'Send recovery link'}
                <ArrowRight size={17} />
              </button>
            </form>
          )}

          {notice && (
            <div className={`auth-notice notice-${notice.type}`}>
              {notice.text}
            </div>
          )}

          {!recovery && (
            <button
              className="auth-back-link"
              type="button"
              onClick={() => setRecoveryMode(false)}
            >
              <ArrowLeft size={15} /> Back to sign in
            </button>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className={`netra-auth ${theme === 'light' ? 'auth-light' : ''}`}>
      <FlowField className="auth-flow-field" density={1} speed={0.7} />

      <div className="auth-netra-wordmark" aria-label="NETRA">
        NETRA
      </div>

      <div className="auth-top-controls">
        <SwitchButton
          theme={theme}
          onThemeChange={setTheme}
          size="sm"
          showLabel={false}
        />
      </div>

      <div className="auth-layout">
        <section className="auth-intro" aria-label="NETRA">
          <div className="auth-intro-word">NETRA</div>
        </section>

        <section className="auth-panel">
          <div className="auth-panel-top">
            <span>FACULTY ACCESS</span>
            <span className="auth-encrypted">
              <LockKeyhole size={12} /> SECURE SESSION
            </span>
          </div>

          <CardFlip
            axis="y"
            flipped={flipped}
            onFlippedChange={setFlipped}
            label="NETRA faculty authentication"
            className="netra-auth-flip"
            faceClassName="netra-auth-flip-face"
            front={front}
            back={back}
          />

          {notice && (
            <div className={`auth-notice notice-${notice.type}`}>
              {notice.text}
            </div>
          )}

          <div className="auth-panel-bottom">
            <span>SUPABASE AUTHENTICATION</span>
            <span>NETRA</span>
          </div>
        </section>
      </div>
    </main>
  );
}

