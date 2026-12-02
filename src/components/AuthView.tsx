import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, KeyRound, Loader2, UserPlus } from 'lucide-react';
import type { RoutePath, SlateUser } from '../types/slate';
import { CDO_BARANGAYS } from '../utils/dpwhCalculations';
import { checkUsernameExists, loginUser, registerUser } from '../services/dataService';

interface AuthViewProps {
  onAuthSuccess: (user: SlateUser) => void | Promise<void>;
  onNavigate: (route: RoutePath) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthSuccess, onNavigate }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [barangay, setBarangay] = useState('Carmen');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usernameFound, setUsernameFound] = useState(false);

  const trimmedUsername = username.trim();
  const showLoginVerifyIndicator = mode === 'login' && trimmedUsername.length > 0;

  useEffect(() => {
    setUsernameFound(false);
    if (mode !== 'login' || !trimmedUsername) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const exists = await checkUsernameExists(trimmedUsername);
        if (!cancelled && exists) {
          setUsernameFound(true);
        }
      } catch {
        // Non-blocking check: stays in loading spinner if unresolved
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, trimmedUsername]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await loginUser(username, password);
        await onAuthSuccess(user);
      } else {
        const user = await registerUser({
          username,
          password,
          fullName,
          organization,
          barangay,
        });
        await onAuthSuccess(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-10 px-6">
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] hover:text-[#005f73] dark:hover:text-[#ffb606] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Welcome</span>
        </button>

        <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          {/* Header Strip */}
          <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-8 py-6 border-b-2 border-[#ffb606]">
            <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#ffb606] mb-1">
              SLATE Account Entry · Unified Workspace Access
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {mode === 'login' ? 'Sign In to Workspace' : 'Create SLATE Account'}
            </h1>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-[#1b1e20] dark:border-[#6c7476]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-3.5 px-4 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                mode === 'login'
                  ? 'bg-[#005f73] text-[#fbf8ef]'
                  : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Log In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-3.5 px-4 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 ${
                mode === 'signup'
                  ? 'bg-[#005f73] text-[#fbf8ef]'
                  : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Sign Up</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            {error && (
              <div
                role="alert"
                className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-semibold"
              >
                Error: {error}
              </div>
            )}

            {mode === 'signup' && (
              <>
                <div className="font-serif-prose p-4 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                  Every SLATE account unlocks both <strong>Estimator</strong> tools (BOQ Calculator,
                  DPWH Concrete &amp; CHB Takeoffs, Bulk Ordering) and <strong>Uploader</strong>{' '}
                  capabilities (CDO Hardware Rate Updates) inside your Dashboard.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-org"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                    >
                      Firm, University, or Hardware Depot
                    </label>
                    <input
                      id="auth-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Organization or depot"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-barangay"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                  >
                    Primary CDO Barangay
                  </label>
                  <select
                    id="auth-barangay"
                    value={barangay}
                    onChange={(e) => setBarangay(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
                  >
                    {CDO_BARANGAYS.filter((b) => b !== 'All Barangays').map((b) => (
                      <option key={b} value={b}>
                        Brgy. {b}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <input
                    id="auth-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setUsernameFound(false);
                    }}
                    placeholder="Enter username"
                    className={`w-full py-2.5 pl-3.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] font-mono-tabular ${
                      showLoginVerifyIndicator ? 'pr-10' : 'pr-3.5'
                    }`}
                  />
                  {showLoginVerifyIndicator && (
                    <span
                      aria-label={
                        usernameFound
                          ? 'Username verified in database'
                          : 'Checking username in database'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center pointer-events-none"
                    >
                      {usernameFound ? (
                        <Check className="w-4 h-4 text-[#3b5a4a] dark:text-[#ffb606]" strokeWidth={2.75} />
                      ) : (
                        <Loader2 className="w-4 h-4 animate-spin text-[#005f73] dark:text-[#0081a7]" />
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-6 text-sm font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'login'
                ? 'Enter Dashboard'
                : 'Create Account & Enter Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
};
