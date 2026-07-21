import { useState } from 'react';
import { useAuth, useUser } from '../lib/auth';
import { insforge } from '../lib/insforge';

type AuthView = 'sign-in' | 'sign-up' | 'verify-email';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded, signIn, signUp, signInAsGuest } = useAuth();
  const { user } = useUser();
  const [view, setView] = useState<AuthView>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-deep)]">
        <div className="w-10 h-10 rounded-full border-2 border-transparent border-t-[var(--accent-primary)] border-r-[var(--accent-cyan)] animate-spin" />
      </div>
    );
  }

  if (isSignedIn && user) {
    return <>{children}</>;
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (result && 'error' in result && result.error) {
        setError(String(result.error));
      }
    } catch {
      setError('Sign in failed. Please try again.');
    }
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await signUp(email, password, { name });
      if (result && 'error' in result && result.error) {
        setError(String(result.error));
      } else if (result && 'requireEmailVerification' in result && result.requireEmailVerification) {
        setPendingEmail(email);
        setView('verify-email');
      }
    } catch {
      setError('Sign up failed. Please try again.');
    }
    setLoading(false);
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data, error: err } = await insforge.auth.verifyEmail({ email: pendingEmail, otp });
      if (err) {
        setError(err.message || 'Invalid verification code');
      } else if (data?.accessToken) {
        const signInResult = await signIn(pendingEmail, password);
        if (signInResult && 'error' in signInResult && signInResult.error) {
          setError(String(signInResult.error));
        }
      }
    } catch {
      setError('Verification failed. Please try again.');
    }
    setLoading(false);
  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signInAsGuest();
      if (result && 'error' in result && result.error) {
        setError(String(result.error));
      }
    } catch {
      setError('Could not start a guest session. Please try again.');
    }
    setLoading(false);
  };

  const handleResendCode = async () => {
    setError('');
    await insforge.auth.resendVerificationEmail({ email: pendingEmail });
    setError('Verification code resent!');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-deep)] px-4 relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-[600px] h-[600px] bg-violet-600/[0.08] rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/3 w-[500px] h-[500px] bg-cyan-600/[0.05] rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-fuchsia-600/[0.04] rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-sm relative z-10 animate-fade-in-up">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold gradient-text mb-2">ProjectFlow</h1>
          <p className="text-[var(--text-secondary)] text-sm">
            {view === 'sign-in' && 'Welcome back! Sign in to continue'}
            {view === 'sign-up' && 'Create your account to get started'}
            {view === 'verify-email' && 'Almost there! Verify your email'}
          </p>
        </div>

        <div className="glass-card p-6 animate-fade-in-up stagger-1">
          {error && (
            <div className={`mb-4 p-3 rounded-xl text-sm border ${
              error.includes('resent')
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
            }`}>
              {error}
            </div>
          )}

          {view === 'sign-in' && (
            <>
              <button
                type="button"
                onClick={handleGuest}
                disabled={loading}
                className="w-full py-2.5 btn-vibrant text-sm font-medium disabled:opacity-40 mb-4"
              >
                {loading ? 'Starting…' : 'Continue as Guest'}
              </button>
              <p className="text-center text-xs text-[var(--text-muted)] mb-4">
                Explore the full app instantly — no account needed.
              </p>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-xs text-[var(--text-muted)]">or sign in with email</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </>
          )}

          {view === 'sign-in' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full glow-input px-4 py-2.5 text-sm"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full glow-input px-4 py-2.5 text-sm"
                  placeholder="Your password"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-medium rounded-xl border border-white/10 text-[var(--text-secondary)] hover:bg-white/[0.04] transition-colors disabled:opacity-40"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {view === 'sign-up' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full glow-input px-4 py-2.5 text-sm"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full glow-input px-4 py-2.5 text-sm"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full glow-input px-4 py-2.5 text-sm"
                  placeholder="Min 6 characters"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 btn-vibrant text-sm font-medium disabled:opacity-40"
              >
                {loading ? 'Creating account...' : 'Sign Up'}
              </button>
            </form>
          )}

          {view === 'verify-email' && (
            <form onSubmit={handleVerifyEmail} className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                We sent a 6-digit code to <strong className="text-[var(--accent-primary)]">{pendingEmail}</strong>
              </p>
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Verification Code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full glow-input px-4 py-3 text-center tracking-[0.4em] text-lg font-mono"
                  placeholder="000000"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-2.5 btn-vibrant text-sm font-medium disabled:opacity-40"
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>
              <button
                type="button"
                onClick={handleResendCode}
                className="w-full text-sm text-[var(--accent-primary)] hover:text-[var(--accent-violet)] transition-colors"
              >
                Resend code
              </button>
            </form>
          )}
        </div>

        {view !== 'verify-email' && (
          <p className="text-center text-sm text-[var(--text-muted)] mt-5 animate-fade-in-up stagger-2">
            {view === 'sign-in' ? (
              <>
                Don&apos;t have an account?{' '}
                <button onClick={() => { setView('sign-up'); setError(''); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-violet)] font-medium transition-colors">
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button onClick={() => { setView('sign-in'); setError(''); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-violet)] font-medium transition-colors">
                  Sign In
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
