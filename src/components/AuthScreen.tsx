import { type FormEvent, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, Globe, KeyRound, Mail, Package, ShieldCheck, TrendingUp, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { LANGUAGES, type LanguageCode, type TranslationKeys } from '../lib/i18n';

const AUTH_HERO_IMG = '/src/assets/images/stocksense_auth_hero_1797912667581.jpg';
const SHOP_EMBLEM_IMG = '/src/assets/images/stocksense_shop_emblem_1797912666801.jpg';

type AuthMode = 'signin' | 'signup' | 'reset';

function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use "Continue with Google" for instant access.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

interface AuthScreenProps {
  lang: LanguageCode;
  onChangeLang: (code: LanguageCode) => void;
  t: TranslationKeys;
}

export function AuthScreen({ lang, onChangeLang, t }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user);
        setNotice(
          'Account created. We sent a verification link to your inbox—please verify your email to enable cloud writes.',
        );
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('Password reset instructions have been sent to your email address.');
        setMode('signin');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D14] text-gray-100 grid lg:grid-cols-12">
      {/* Left editorial panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#0B1019]">
        {!heroError ? (
          <img
            src={AUTH_HERO_IMG}
            alt="Organized dark boutique retail stockroom shelves"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F1824] via-[#090D14] to-[#0B1A16]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090D14] via-[#090D14]/60 to-[#090D14]/35" />

        <div className="relative z-10 p-10 flex items-center gap-3">
          {!emblemError ? (
            <img
              src={SHOP_EMBLEM_IMG}
              alt="StockSense emblem"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-9 w-9 rounded-lg object-cover border border-white/10"
            />
          ) : (
            <div className="h-9 w-9 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
              <Package className="h-5 w-5 text-emerald-400" />
            </div>
          )}
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            StockSense
          </span>
        </div>

        <div className="relative z-10 p-10 max-w-xl">
          <h1 className="font-display text-4xl xl:text-5xl font-semibold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
            {t.authHeroTitle}
          </h1>
          <p className="mt-5 text-base text-gray-300 leading-relaxed max-w-lg">
            {t.authHeroSubtitle}
          </p>

          <div className="mt-9 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium mb-1">
                <Package className="h-3.5 w-3.5" />
                Live Stock
              </div>
              <p className="text-sm text-gray-300 leading-snug">
                Auto-deducted on every recorded sale.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                Restock Math
              </div>
              <p className="text-sm text-gray-300 leading-snug">
                Order quantities tied to 30-day velocity.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium mb-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner Private
              </div>
              <p className="text-sm text-gray-300 leading-snug">
                Every record isolated to your account.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right auth panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-3 mb-8">
            <div className="lg:hidden flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
                <Package className="h-5 w-5 text-emerald-400" />
              </div>
              <span className="font-display text-lg font-semibold tracking-tight text-white">
                StockSense
              </span>
            </div>
            <div className="ml-auto inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0F1520] px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <select
                aria-label={t.languageLabel}
                value={lang}
                onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-medium text-gray-200 focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#0F1520] text-gray-100">
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {mode === 'signin'
              ? t.authSignInTitle
              : mode === 'signup'
                ? t.authSignUpTitle
                : t.authResetTitle}
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {mode === 'signin'
              ? 'Access your inventory, daily sales ledger, and stock alerts.'
              : mode === 'signup'
                ? 'Start tracking products, margins, and reorder points in minutes.'
                : 'Enter your account email and we will send a password recovery link.'}
          </p>

          {/* Primary Google sign-in */}
          {mode !== 'reset' && (
            <div className="mt-7">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="w-full h-11 inline-flex items-center justify-center gap-3 rounded-lg bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {googleLoading ? 'Signing in...' : t.authContinueGoogle}
              </button>

              <div className="my-6 flex items-center gap-3 text-xs text-gray-500">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span>{t.authOrEmail}</span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-200 leading-snug">
              {notice}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-gray-300 mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-11 rounded-lg border border-white/10 bg-[#0F1520] px-3.5 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-gray-300 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourshop.com"
                  className="w-full h-11 rounded-lg border border-white/10 bg-[#0F1520] pl-10 pr-3.5 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-gray-300">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setMode('reset');
                      }}
                      className="text-xs text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-11 rounded-lg border border-white/10 bg-[#0F1520] pl-10 pr-3.5 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign in with email'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-400">
            {mode === 'signin' ? (
              <>
                New to StockSense?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode('signup');
                  }}
                  className="font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode('signin');
                  }}
                  className="font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <p className="mt-8 text-xs text-gray-500 leading-relaxed">
            Recommended: Google sign-in is pre-configured for instant workspace access. Email and
            password login requires the Email/Password provider enabled in your Firebase Console.
          </p>
        </div>
      </div>
    </div>
  );
}
