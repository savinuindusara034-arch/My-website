import React, { useState } from 'react';
import { Lock, LogOut, Mail, ShieldAlert } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  loginAdminWithEmailPassword,
  loginAdminWithGoogle,
  logoutAdmin,
  requestAdminPasswordReset,
} from '../lib/firebase';

export function AdminLoginPage() {
  const { authReady, user, isAdmin, navigate, showToast } = useMarketplace();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!authReady) {
    return (
      <main className="max-w-md mx-auto px-4 py-24 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">Verifying session...</p>
      </main>
    );
  }

  if (user && !isAdmin) {
    return (
      <main className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Signed in as <span className="font-semibold text-slate-900 dark:text-slate-200">{user.email}</span>. Only authorized NEXORA MARKET administrators can manage products and store settings.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => logoutAdmin()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B162C] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </main>
    );
  }

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please verify your owner credentials.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not yet enabled in Firebase Console -> Authentication -> Sign-in method. Use Google Sign-In below or enable Email/Password.';
      case 'auth/too-many-requests':
        return 'Too many failed login attempts. Please wait a few minutes or reset your password.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in popup was closed before completing authentication.';
      default:
        return err instanceof Error ? err.message : 'Authentication failed.';
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      if (resetMode) {
        await requestAdminPasswordReset(email);
        showToast('Password reset email sent if the account exists.');
        setResetMode(false);
      } else {
        await loginAdminWithEmailPassword(email, password);
        showToast('Signed in to NEXORA MARKET.');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await loginAdminWithGoogle();
      showToast('Authenticated via Google.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#0B162C] dark:bg-orange-500 text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {resetMode ? 'Reset Admin Password' : 'NEXORA MARKET Admin'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Authorized owner access only. Public visitor registration is disabled.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@nexoramarket.com"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {!resetMode && (
            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#0B162C] dark:bg-orange-500 hover:bg-[#15294F] dark:hover:bg-orange-600 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Processing...'
              : resetMode
              ? 'Send Reset Link'
              : 'Sign In with Email'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              setResetMode((v) => !v);
              setErrorMsg('');
            }}
            className="text-orange-600 dark:text-orange-400 font-semibold hover:underline cursor-pointer"
          >
            {resetMode ? 'Back to Sign In' : 'Forgot password?'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Back to Storefront
          </button>
        </div>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white dark:bg-slate-900 text-slate-400">or</span>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
        >
          Continue with Google Owner Account
        </button>
      </div>
    </main>
  );
}
