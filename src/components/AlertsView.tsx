import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  PackagePlus,
  Send,
} from 'lucide-react';
import type { TranslationKeys } from '../lib/i18n';
import {
  DEFAULT_ALERT_EMAIL,
  type DigestFrequency,
  formatTimestamp,
  getStockStatus,
  type InventoryItem,
  LIMITS,
  type StockAlert,
  type UserProfile,
} from '../types/stock';
import {
  buildOutOfStockMailtoUrl,
  type ProfileUpdateInput,
} from '../services/dataService';

interface AlertsViewProps {
  items: InventoryItem[];
  alerts: StockAlert[];
  profile: UserProfile | null;
  t: TranslationKeys;
  emailConfigured: boolean | null;
  emailError: { message: string; code?: string } | null;
  onDismissEmailError: () => void;
  onSendOutOfStockEmail: (item: InventoryItem) => Promise<void>;
  onSendTestEmail: () => Promise<void>;
  onQuickRestock: (item: InventoryItem, targetQty: number) => Promise<void>;
  onResolveAlert: (alertId: string) => Promise<void>;
  onSavePreferences: (input: ProfileUpdateInput) => Promise<void>;
}

export function AlertsView({
  items,
  alerts,
  profile,
  t,
  emailConfigured,
  emailError,
  onDismissEmailError,
  onSendOutOfStockEmail,
  onSendTestEmail,
  onQuickRestock,
  onResolveAlert,
  onSavePreferences,
}: AlertsViewProps) {
  const [logFilter, setLogFilter] = useState<'active' | 'resolved' | 'all'>('active');
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(
    profile?.emailAlertsEnabled ?? true,
  );
  const [smsAlertsEnabled, setSmsAlertsEnabled] = useState(profile?.smsAlertsEnabled ?? false);
  const [alertEmail, setAlertEmail] = useState(
    profile?.alertEmail || DEFAULT_ALERT_EMAIL,
  );
  const [alertPhone, setAlertPhone] = useState(profile?.alertPhone || '');
  const [digestFrequency, setDigestFrequency] = useState<DigestFrequency>(
    profile?.digestFrequency || 'instant',
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedPrefs, setSavedPrefs] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setEmailAlertsEnabled(profile.emailAlertsEnabled);
    setSmsAlertsEnabled(profile.smsAlertsEnabled);
    setAlertEmail(profile.alertEmail || DEFAULT_ALERT_EMAIL);
    setAlertPhone(profile.alertPhone);
    setDigestFrequency(profile.digestFrequency);
  }, [profile]);

  const lowStockItems = useMemo(
    () =>
      items
        .filter((i) => getStockStatus(i) !== 'healthy')
        .sort((a, b) => a.quantity - b.quantity),
    [items],
  );

  const filteredAlerts = useMemo(() => {
    if (logFilter === 'all') return alerts;
    return alerts.filter((a) => a.status === logFilter);
  }, [alerts, logFilter]);

  const handleCopyDigest = async () => {
    const lines = [
      `StockSense Low-Stock Digest (${new Date().toLocaleDateString()})`,
      `Shop: ${profile?.shopName || 'My Shop'}`,
      '',
      ...lowStockItems.map((i) => {
        const target = Math.max(i.reorderThreshold * 2, i.reorderThreshold + 10);
        const order = Math.max(1, target - i.quantity);
        return `- ${i.name} (${i.sku}): ${i.quantity} left (min ${i.reorderThreshold}) — Suggested order: +${order}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleSavePrefs = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingPrefs(true);
    setSavedPrefs(false);
    try {
      await onSavePreferences({
        displayName: profile.displayName,
        shopName: profile.shopName,
        currency: profile.currency,
        defaultReorderThreshold: profile.defaultReorderThreshold,
        emailAlertsEnabled,
        smsAlertsEnabled,
        alertEmail,
        alertPhone,
        digestFrequency,
      });
      setSavedPrefs(true);
      setTimeout(() => setSavedPrefs(false), 2500);
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Active Low Stock Monitor + Alert History */}
      <div className="lg:col-span-7 space-y-6">
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                {t.currentLowStock}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5 tabular-nums">
                {lowStockItems.length} item{lowStockItems.length === 1 ? '' : 's'} at or below
                reorder threshold
              </p>
            </div>
            {lowStockItems.length > 0 && (
              <button
                type="button"
                onClick={handleCopyDigest}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090D14] px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied summary' : 'Copy Order List'}
              </button>
            )}
          </div>

          {lowStockItems.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No active stock shortages</p>
              <p className="mt-1 text-xs text-gray-400">
                Alerts appear automatically here whenever stock drops at or below an item&apos;s
                reorder threshold.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {lowStockItems.map((item) => {
                const isOut = item.quantity <= 0;
                const restockTarget = Math.max(item.reorderThreshold * 2, item.reorderThreshold + 10);
                return (
                  <li
                    key={item.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <AlertTriangle
                          className={`h-4 w-4 shrink-0 ${isOut ? 'text-red-400' : 'text-amber-400'}`}
                        />
                        <p className="text-sm font-semibold text-white truncate">{item.name}</p>
                      </div>
                      <p className="mt-1 text-xs text-gray-400 font-mono tabular-nums">
                        {item.sku} · {item.quantity} in stock · Min {item.reorderThreshold}
                        {item.supplier ? ` · ${item.supplier}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === `email-${item.id}`}
                        onClick={async () => {
                          setBusyId(`email-${item.id}`);
                          try {
                            await onSendOutOfStockEmail(item);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                          isOut
                            ? 'border-red-500/35 bg-red-500/10 text-red-200 hover:bg-red-500/20'
                            : 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        }`}
                      >
                        <Send className="h-3 w-3" />
                        {busyId === `email-${item.id}` ? 'Sending...' : t.sendEmailAlert}
                      </button>
                      <a
                        href={buildOutOfStockMailtoUrl(
                          alertEmail || DEFAULT_ALERT_EMAIL,
                          item,
                          profile?.shopName || 'StockSense Shop',
                        )}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.06] whitespace-nowrap"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {t.openEmailDraft}
                      </a>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={async () => {
                          setBusyId(item.id);
                          try {
                            await onQuickRestock(item, restockTarget);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        {t.restock} ({restockTarget})
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Alert Log */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-gray-400" />
              <h2 className="font-display text-base font-semibold text-white">{t.alertHistory}</h2>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#090D14] p-1 border border-white/[0.06]">
              {(['active', 'resolved', 'all'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLogFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
                    logFilter === tab ? 'bg-[#1A2334] text-white' : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              No {logFilter === 'all' ? '' : logFilter} alert events logged yet.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {filteredAlerts.map((alert) => {
                const channelText =
                  alert.channel === 'sms_queued'
                    ? 'SMS queued'
                    : alert.channel === 'email_queued'
                      ? 'Email queued'
                      : 'In-app';
                return (
                  <li
                    key={alert.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-100 truncate">
                        {alert.itemName}{' '}
                        <span
                          className={`ml-1 text-xs font-medium ${
                            alert.severity === 'critical' ? 'text-red-400' : 'text-amber-400'
                          }`}
                        >
                          ({alert.severity === 'critical' ? 'Out of stock' : 'Low stock'})
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400 font-mono tabular-nums">
                        {alert.quantityAtAlert} left · Min {alert.threshold} · {channelText} ·{' '}
                        {formatTimestamp(alert.createdAt)}
                      </p>
                    </div>
                    {alert.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => onResolveAlert(alert.id)}
                        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
                      >
                        Mark Resolved
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-400 font-medium">Resolved</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Right 5 cols: Notification Preferences */}
      <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0F1520] p-6">
        <h2 className="font-display text-base font-semibold text-white">
          {t.notificationChannels}
        </h2>
        <p className="mt-1 text-xs text-gray-400 leading-relaxed">
          {t.autoEmailNotice}
        </p>

        <div
          className={`mt-4 rounded-lg border p-3 text-xs leading-relaxed ${
            emailConfigured
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          {emailConfigured === null
            ? 'Checking email delivery status...'
            : emailConfigured
              ? t.smtpConfigured
              : t.smtpMissing}
        </div>

        {emailError && (
          <div className="mt-3 rounded-lg border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-100 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-red-200">Last email delivery failed</p>
              <button
                type="button"
                onClick={onDismissEmailError}
                className="text-red-300/80 hover:text-white cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
            <p className="leading-relaxed text-red-100/90">{emailError.message}</p>
            {emailError.code === 'EAUTH' && (
              <div className="pt-1 border-t border-red-500/20 text-red-100/85 space-y-1">
                <p className="font-medium text-red-200">Gmail App Password setup:</p>
                <ol className="list-decimal list-inside space-y-0.5 text-[11px] leading-relaxed">
                  <li>Enable 2-Step Verification on your Google Account.</li>
                  <li>Open Google Account → Security → App passwords and create a new 16-character password.</li>
                  <li>Update <span className="font-mono">SMTP_PASS</span> in your server environment secrets with that 16-character code, and verify <span className="font-mono">SMTP_USER</span> is your full Gmail address.</li>
                </ol>
                <a
                  href="https://myaccount.google.com/apppasswords"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-white underline underline-offset-4 hover:text-red-200"
                >
                  Open Google App Passwords
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSavePrefs} className="mt-5 space-y-5">
          <div className="space-y-3 rounded-lg border border-white/[0.06] bg-[#090D14] p-4">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <span className="block text-sm font-medium text-gray-100">Email Alerts</span>
                  <span className="block text-xs text-gray-400">
                    Auto-email on low-stock &amp; out-of-stock changes
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailAlertsEnabled}
                onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-emerald-500"
              />
            </label>
            <input
              type="email"
              maxLength={LIMITS.EMAIL_MAX}
              disabled={!emailAlertsEnabled}
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              placeholder={DEFAULT_ALERT_EMAIL}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#0F1520] px-3 text-sm text-gray-100 placeholder:text-gray-500 disabled:opacity-40 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-lg border border-white/[0.06] bg-[#090D14] p-4">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div className="flex items-start gap-2.5">
                <MessageSquare className="h-4 w-4 text-sky-400 mt-0.5 shrink-0" />
                <div>
                  <span className="block text-sm font-medium text-gray-100">SMS Alerts</span>
                  <span className="block text-xs text-gray-400">
                    Prioritize mobile text notifications
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={smsAlertsEnabled}
                onChange={(e) => setSmsAlertsEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-emerald-500"
              />
            </label>
            <input
              type="tel"
              maxLength={LIMITS.PHONE_MAX}
              disabled={!smsAlertsEnabled}
              value={alertPhone}
              onChange={(e) => setAlertPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full h-10 rounded-lg border border-white/10 bg-[#0F1520] px-3 font-mono text-sm text-gray-100 placeholder:text-gray-500 disabled:opacity-40 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Alert Frequency
            </label>
            <select
              value={digestFrequency}
              onChange={(e) => setDigestFrequency(e.target.value as DigestFrequency)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="instant">Instant (on every threshold breach)</option>
              <option value="daily">Daily summary digest</option>
              <option value="weekly">Weekly purchasing summary</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="submit"
              disabled={savingPrefs || !profile}
              className="flex-1 h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {savingPrefs
                ? 'Saving preferences...'
                : savedPrefs
                  ? 'Preferences saved'
                  : 'Save Alert Settings'}
            </button>
            <button
              type="button"
              disabled={sendingTest || !emailAlertsEnabled || !alertEmail.trim()}
              onClick={async () => {
                setSendingTest(true);
                try {
                  await onSendTestEmail();
                } finally {
                  setSendingTest(false);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 h-10 rounded-lg border border-white/10 bg-[#090D14] px-4 text-xs font-semibold text-gray-200 hover:bg-white/[0.06] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5 text-emerald-400" />
              {sendingTest ? 'Sending test...' : 'Send Test Email'}
            </button>
          </div>

          <p className="text-xs text-gray-500 leading-relaxed">
            Alerts are logged in your account immediately and emailed automatically whenever an item
            is added, edited, sold, or decremented at or below its reorder threshold. Live email
            delivery uses your server SMTP settings.
          </p>
        </form>
      </div>
    </div>
  );
}
