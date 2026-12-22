import { type FormEvent, useEffect, useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail, signOut, type User } from 'firebase/auth';
import { Check, Globe, KeyRound, LogOut, ShieldCheck, Store } from 'lucide-react';
import { auth } from '../lib/firebase';
import { LANGUAGES, type LanguageCode, type TranslationKeys } from '../lib/i18n';
import { CURRENCIES, type CurrencyCode, LIMITS, type UserProfile } from '../types/stock';
import type { ProfileUpdateInput } from '../services/dataService';

interface SettingsViewProps {
  user: User;
  profile: UserProfile | null;
  lang: LanguageCode;
  onChangeLang: (code: LanguageCode) => void;
  t: TranslationKeys;
  onSaveProfile: (input: ProfileUpdateInput) => Promise<void>;
}

export function SettingsView({ user, profile, lang, onChangeLang, t, onSaveProfile }: SettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || user.displayName || '');
  const [shopName, setShopName] = useState(profile?.shopName || 'My Shop');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency || 'INR');
  const [defaultReorderThreshold, setDefaultReorderThreshold] = useState(
    profile?.defaultReorderThreshold ?? 10,
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [securityMsg, setSecurityMsg] = useState<string | null>(null);
  const [securityErr, setSecurityErr] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setShopName(profile.shopName);
    setCurrency(profile.currency);
    setDefaultReorderThreshold(profile.defaultReorderThreshold);
  }, [profile]);

  const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
  const providerLabel = user.providerData.some((p) => p.providerId === 'google.com')
    ? 'Google Sign-In'
    : 'Email & Password';

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSaved(false);
    try {
      await onSaveProfile({
        displayName,
        shopName,
        currency,
        defaultReorderThreshold,
        alertEmail: profile.alertEmail,
        alertPhone: profile.alertPhone,
        emailAlertsEnabled: profile.emailAlertsEnabled,
        smsAlertsEnabled: profile.smsAlertsEnabled,
        digestFrequency: profile.digestFrequency,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    setSecurityErr(null);
    setSecurityMsg(null);
    if (!user.email) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      setSecurityMsg(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setSecurityErr(err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  const handleSendVerify = async () => {
    setSecurityErr(null);
    setSecurityMsg(null);
    try {
      await sendEmailVerification(user);
      setSecurityMsg(`Verification email sent to ${user.email}.`);
    } catch (err) {
      setSecurityErr(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-5xl">
      {/* Shop Profile */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0F1520] p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.08]">
          <Store className="h-4 w-4 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-white">{t.shopProfile}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">{t.ownerName}</label>
            <input
              type="text"
              required
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">{t.shopName}</label>
            <input
              type="text"
              required
              maxLength={LIMITS.SHOP_NAME_MAX}
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">{t.displayCurrency}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-300 mb-1.5">
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              {t.languageLabel}
            </label>
            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel} ({l.englishLabel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              {t.defaultThreshold}
            </label>
            <input
              type="number"
              min={0}
              max={LIMITS.DEFAULT_THRESHOLD_MAX}
              value={defaultReorderThreshold}
              onChange={(e) => setDefaultReorderThreshold(Number(e.target.value))}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || !profile}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
          >
            {saved && <Check className="h-4 w-4" />}
            {saving ? 'Saving...' : saved ? 'Saved' : t.saveChanges}
          </button>
        </div>
      </form>

      {/* Account Security */}
      <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0F1520] p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.08]">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-white">{t.accountSecurity}</h2>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">Account Email</span>
            <span className="font-mono text-xs text-gray-200 truncate max-w-[200px]">
              {user.email}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">Sign-in Method</span>
            <span className="text-gray-200 text-xs font-medium">{providerLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">Email Verification</span>
            <span
              className={`text-xs font-medium ${user.emailVerified ? 'text-emerald-400' : 'text-amber-400'}`}
            >
              {user.emailVerified ? 'Verified' : 'Pending verification'}
            </span>
          </div>
        </div>

        {securityMsg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            {securityMsg}
          </div>
        )}
        {securityErr && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
            {securityErr}
          </div>
        )}

        <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
          {!user.emailVerified && (
            <button
              type="button"
              onClick={handleSendVerify}
              className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
            >
              Resend Verification Email
            </button>
          )}
          {isPasswordUser && (
            <button
              type="button"
              onClick={handlePasswordReset}
              className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#090D14] px-4 text-xs font-medium text-gray-200 hover:bg-white/[0.06] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Send Password Reset Email
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-4 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out of StockSense
          </button>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed">
          All inventory, sales, alerts, and ticket documents are scoped strictly to your account ID
          with server-enforced access rules.
        </p>
      </div>
    </div>
  );
}
