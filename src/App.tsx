/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Globe,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  isOfflineError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  getSavedLanguage,
  LANGUAGES,
  type LanguageCode,
  saveLanguage,
  TRANSLATIONS,
} from './lib/i18n';
import {
  addIndianStarterItems,
  adjustInventoryQuantity,
  buildOutOfStockMailtoUrl,
  checkEmailServerStatus,
  createAlertLogForItem,
  createInventoryItem,
  createSupportTicket,
  deleteInventoryItem,
  deleteSaleTransaction,
  ensureUserProfile,
  recordSaleTransaction,
  resolveAlert,
  resolveSupportTicket,
  seedSampleStoreData,
  sendOutOfStockEmail,
  updateInventoryItem,
  updateUserProfile,
} from './services/dataService';
import {
  DEFAULT_ALERT_EMAIL,
  getStockStatus,
  type InventoryItem,
  type InventoryItemInput,
  type NavPage,
  type SaleTransaction,
  type SaleTransactionInput,
  type StockAlert,
  type SupportTicket,
  type TicketCategory,
  type UserProfile,
} from './types/stock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { SalesView } from './components/SalesView';
import { AlertsView } from './components/AlertsView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { SupportView } from './components/SupportView';

const SHOP_EMBLEM_IMG = '/src/assets/images/stocksense_shop_emblem_1797912666801.jpg';

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'sales', label: 'Sales', icon: Receipt },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'support', label: 'Support', icon: LifeBuoy },
];

function StockSenseApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<SaleTransaction[]>([]);
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [page, setPage] = useState<NavPage>('dashboard');
  const [lang, setLang] = useState<LanguageCode>(() => getSavedLanguage());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emblemError, setEmblemError] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [emailError, setEmailError] = useState<{ message: string; code?: string } | null>(null);
  const [dbOffline, setDbOffline] = useState(false);
  const [retryingDb, setRetryingDb] = useState(false);

  // Shared modal states so top-bar CTA works from any view
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [addingIndianItems, setAddingIndianItems] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    kind: 'ok' | 'warn' | 'err';
    actionHref?: string;
    actionLabel?: string;
  } | null>(null);

  const t = TRANSLATIONS[lang];

  const handleChangeLang = (next: LanguageCode) => {
    setLang(next);
    saveLanguage(next);
  };

  const showToast = (
    msg: string,
    kind: 'ok' | 'warn' | 'err' = 'ok',
    actionHref?: string,
    actionLabel?: string,
  ) => {
    setToast({ msg, kind, actionHref, actionLabel });
    setTimeout(() => {
      setToast((cur) => (cur?.msg === msg ? null : cur));
    }, actionHref ? 7000 : 3500);
  };

  // Startup connectivity probe
  useEffect(() => {
    let active = true;
    testConnection().then((ok) => {
      if (active) setDbOffline(!ok);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setItems([]);
        setSales([]);
        setAlerts([]);
        setTickets([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Ensure owner profile doc + attach bounded owner-scoped live listeners
  const uid = user?.uid;
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid || !user) return;
    setDataLoading(true);

    let cancelled = false;
    if (emailVerified) {
      ensureUserProfile(user)
        .then(() => {
          if (!cancelled) setDbOffline(false);
        })
        .catch((err) => {
          if (cancelled) return;
          if (isOfflineError(err)) {
            setDbOffline(true);
          } else {
            console.error('Profile bootstrap error:', err);
          }
        });
    }

    user
      .getIdToken()
      .then((token) => checkEmailServerStatus(token))
      .then((ok) => {
        if (!cancelled) setEmailConfigured(ok);
      })
      .catch(() => {
        if (!cancelled) setEmailConfigured(false);
      });

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        setDbOffline(false);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        if (isOfflineError(error)) {
          setDbOffline(true);
          return;
        }
        console.warn('Profile read notice:', error.message);
      },
    );

    const invQuery = query(
      collection(db, 'inventory'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const unsubItems = onSnapshot(
      invQuery,
      (snapshot) => {
        setDbOffline(false);
        const next: InventoryItem[] = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<InventoryItem, 'id'>),
          }))
          .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
        setItems(next);
        setDataLoading(false);
      },
      (error) => {
        setDataLoading(false);
        if (isOfflineError(error)) {
          setDbOffline(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'inventory');
      },
    );

    const salesQuery = query(
      collection(db, 'sales'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const unsubSales = onSnapshot(
      salesQuery,
      (snapshot) => {
        const next: SaleTransaction[] = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SaleTransaction, 'id'>),
          }))
          .sort((a, b) => {
            if (b.saleDate !== a.saleDate) return b.saleDate.localeCompare(a.saleDate);
            return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
          });
        setSales(next);
      },
      (error) => {
        if (isOfflineError(error)) {
          setDbOffline(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'sales');
      },
    );

    const alertsQuery = query(
      collection(db, 'alerts'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubAlerts = onSnapshot(
      alertsQuery,
      (snapshot) => {
        const next = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StockAlert, 'id'>),
          }))
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setAlerts(next);
      },
      (error) => {
        if (isOfflineError(error)) {
          setDbOffline(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'alerts');
      },
    );

    const ticketsQuery = query(
      collection(db, 'supportTickets'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubTickets = onSnapshot(
      ticketsQuery,
      (snapshot) => {
        const next = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SupportTicket, 'id'>),
          }))
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setTickets(next);
      },
      (error) => {
        if (isOfflineError(error)) {
          setDbOffline(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'supportTickets');
      },
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubItems();
      unsubSales();
      unsubAlerts();
      unsubTickets();
    };
  }, [authReady, uid, emailVerified, user]);

  const lowStockCount = useMemo(
    () => items.filter((i) => getStockStatus(i) !== 'healthy').length,
    [items],
  );

  const currency = profile?.currency || 'INR';

  const handleSendOutOfStockEmail = async (item: InventoryItem) => {
    if (!user) return;
    const recipient = (profile?.alertEmail || DEFAULT_ALERT_EMAIL).trim();
    if (!recipient) {
      showToast('Set an alert email in Alerts → Notification Channels first.', 'warn');
      return;
    }
    const shopName = profile?.shopName || 'StockSense Shop';
    const isOut = item.quantity <= 0;
    const alertLabel = isOut ? 'Out-of-stock' : 'Low-stock';
    try {
      const token = await user.getIdToken();
      const result = await sendOutOfStockEmail(token, {
        to: recipient,
        item,
        shopName,
      });
      if (result.sent) {
        setEmailConfigured(true);
        setEmailError(null);
        showToast(`${alertLabel} email sent to ${recipient}.`);
      } else if (!result.configured) {
        setEmailConfigured(false);
        setEmailError(null);
        showToast(
          `SMTP not configured yet. Draft email ready for "${item.name}".`,
          'warn',
          buildOutOfStockMailtoUrl(recipient, item, shopName),
          t.openEmailDraft,
        );
      } else {
        const msg = result.error || 'Could not send alert email.';
        setEmailError({ message: msg, code: result.errorCode });
        showToast(
          msg,
          'err',
          buildOutOfStockMailtoUrl(recipient, item, shopName),
          t.openEmailDraft,
        );
      }
    } catch {
      const msg = `Could not send automatic email for "${item.name}".`;
      setEmailError({ message: msg });
      showToast(
        msg,
        'warn',
        buildOutOfStockMailtoUrl(recipient, item, shopName),
        t.openEmailDraft,
      );
    }
  };

  const handleSendTestEmail = async () => {
    if (!user) return;
    const recipient = (profile?.alertEmail || DEFAULT_ALERT_EMAIL).trim();
    if (!recipient) {
      showToast('Enter an alert email address first.', 'warn');
      return;
    }
    const shopName = profile?.shopName || 'StockSense Shop';
    try {
      const token = await user.getIdToken();
      const result = await sendOutOfStockEmail(token, {
        to: recipient,
        shopName,
        isTest: true,
      });
      if (result.sent) {
        setEmailConfigured(true);
        setEmailError(null);
        showToast(`Test alert email sent to ${recipient}.`);
      } else if (!result.configured) {
        setEmailConfigured(false);
        setEmailError(null);
        showToast('SMTP is not configured yet in server secrets.', 'warn');
      } else {
        const msg = result.error || 'Could not send test email.';
        setEmailError({ message: msg, code: result.errorCode });
        showToast(msg, 'err');
      }
    } catch {
      const msg = 'Could not reach the email alert server route.';
      setEmailError({ message: msg });
      showToast(msg, 'err');
    }
  };

  // Action handlers
  const handleCreateItem = async (input: InventoryItemInput) => {
    if (!uid) return;
    const newId = await createInventoryItem(uid, input);
    const safeQty = Math.max(0, Math.round(input.quantity));
    const safeThreshold = Math.max(0, Math.round(input.reorderThreshold));
    if (safeQty <= safeThreshold) {
      const createdItem: InventoryItem = {
        id: newId,
        ownerId: uid,
        name: input.name.trim(),
        sku: input.sku.trim().toUpperCase(),
        category: input.category.trim() || 'Other',
        description: input.description.trim(),
        quantity: safeQty,
        price: input.price,
        costPrice: input.costPrice,
        reorderThreshold: safeThreshold,
        supplier: input.supplier.trim(),
      };
      await createAlertLogForItem(uid, createdItem, profile);
      if (profile?.emailAlertsEnabled ?? true) {
        await handleSendOutOfStockEmail(createdItem);
      } else {
        showToast(`Added "${input.name}" (low-stock alert logged).`, 'warn');
      }
    } else {
      showToast(`Added "${input.name}" to inventory.`);
    }
  };

  const handleUpdateItem = async (id: string, input: InventoryItemInput) => {
    const prev = items.find((i) => i.id === id);
    await updateInventoryItem(id, input);
    const safeQty = Math.max(0, Math.round(input.quantity));
    const safeThreshold = Math.max(0, Math.round(input.reorderThreshold));
    if (uid && prev && safeQty <= safeThreshold && safeQty < prev.quantity) {
      const updatedItem: InventoryItem = {
        ...prev,
        ...input,
        sku: input.sku.trim().toUpperCase(),
        quantity: safeQty,
        reorderThreshold: safeThreshold,
      };
      await createAlertLogForItem(uid, updatedItem, profile);
      if (profile?.emailAlertsEnabled ?? true) {
        await handleSendOutOfStockEmail(updatedItem);
      } else {
        showToast(`Updated "${input.name}" (low-stock alert logged).`, 'warn');
      }
    } else {
      showToast(`Updated "${input.name}".`);
    }
  };

  const handleAdjustQty = async (item: InventoryItem, newQty: number) => {
    if (!uid) return;
    await adjustInventoryQuantity(uid, item, newQty, profile);
    const safeQty = Math.max(0, Math.round(newQty));
    const crossedOrLowered = safeQty <= item.reorderThreshold && safeQty < item.quantity;
    if (crossedOrLowered && (profile?.emailAlertsEnabled ?? true)) {
      await handleSendOutOfStockEmail({ ...item, quantity: safeQty });
    } else if (crossedOrLowered) {
      showToast(`Updated "${item.name}" to ${safeQty} (low-stock alert logged).`, 'warn');
    } else {
      showToast(`Updated stock for "${item.name}" to ${safeQty}.`);
    }
  };

  const handleDeleteItem = async (id: string) => {
    await deleteInventoryItem(id);
    showToast('Product removed from inventory.');
  };

  const handleRecordSale = async (item: InventoryItem, input: SaleTransactionInput) => {
    if (!uid) return;
    const { triggeredAlert } = await recordSaleTransaction(uid, item, input, profile);
    const remainingQty = Math.max(0, item.quantity - Math.round(input.quantity));
    if (triggeredAlert && (profile?.emailAlertsEnabled ?? true)) {
      await handleSendOutOfStockEmail({ ...item, quantity: remainingQty });
    } else if (triggeredAlert) {
      showToast(`Sale recorded. Low-stock alert triggered for "${item.name}".`, 'warn');
    } else {
      showToast(`Recorded sale of ${input.quantity}× ${item.name}.`);
    }
  };

  const handleDeleteSale = async (sale: SaleTransaction, restoreStock: boolean) => {
    const matched = items.find((i) => i.id === sale.itemId);
    await deleteSaleTransaction(sale, restoreStock, matched);
    showToast(restoreStock ? 'Sale voided and stock restored.' : 'Sale transaction removed.');
  };

  const handleSeed = async () => {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleStoreData(uid);
      showToast('Loaded 6 Indian store items and 4 recent sales.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load sample data.', 'err');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddIndianItems = async () => {
    if (!uid) return;
    setAddingIndianItems(true);
    try {
      await addIndianStarterItems(uid);
      showToast('Added 6 Indian retail items to inventory.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add Indian items.', 'err');
    } finally {
      setAddingIndianItems(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090D14] flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading StockSense...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen lang={lang} onChangeLang={handleChangeLang} t={t} />;
  }

  const initials = (profile?.displayName || user.displayName || user.email || 'S')
    .slice(0, 2)
    .toUpperCase();

  const navigate = (next: NavPage) => {
    setPage(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#090D14] text-gray-100 flex">
      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#0B1019] border-r border-white/[0.08] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            {!emblemError ? (
              <img
                src={SHOP_EMBLEM_IMG}
                alt="StockSense"
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="h-7 w-7 rounded-md object-cover border border-white/10"
              />
            ) : (
              <div className="h-7 w-7 rounded-md bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
                <Package className="h-4 w-4 text-emerald-400" />
              </div>
            )}
            <span className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap">
              StockSense
            </span>
          </button>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = page === id;
            const navLabelMap: Record<NavPage, string> = {
              dashboard: t.navDashboard,
              inventory: t.navInventory,
              sales: t.navSales,
              alerts: t.navAlerts,
              insights: t.navInsights,
              settings: t.navSettings,
              support: t.navSupport,
            };
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#151E2E] text-white'
                    : 'text-gray-400 hover:text-gray-100 hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : ''}`} />
                  {navLabelMap[id]}
                </span>
                {id === 'alerts' && lowStockCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Language switcher */}
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0F1520] px-2.5 py-2">
            <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <select
              aria-label={t.languageLabel}
              value={lang}
              onChange={(e) => handleChangeLang(e.target.value as LanguageCode)}
              className="w-full bg-transparent text-xs font-medium text-gray-200 focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-[#0F1520] text-gray-100">
                  {l.nativeLabel} ({l.englishLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Owner profile footer */}
        <div className="p-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || 'Shop Owner'}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-xs font-semibold text-emerald-300 shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-gray-100 truncate">
                {profile?.shopName || 'My Shop'}
              </p>
              <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              aria-label="Sign out"
              onClick={() => signOut(auth)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#090D14]/90 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-semibold text-white truncate">
              {
                (
                  {
                    dashboard: t.pageDashboard,
                    inventory: t.pageInventory,
                    sales: t.pageSales,
                    alerts: t.pageAlerts,
                    insights: t.pageInsights,
                    settings: t.pageSettings,
                    support: t.pageSupport,
                  } as Record<NavPage, string>
                )[page]
              }
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {page === 'inventory' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setItemModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                {t.addProduct}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPage('sales');
                  setSaleModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                {t.recordSale}
              </button>
            )}
          </div>
        </header>

        {dbOffline && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <span>
              Unable to reach the cloud database right now. Check your internet connection or
              disable blockers for firestore.googleapis.com, then retry.
            </span>
            <button
              type="button"
              disabled={retryingDb}
              onClick={async () => {
                setRetryingDb(true);
                try {
                  const ok = await testConnection();
                  setDbOffline(!ok);
                  if (ok && user && emailVerified) {
                    await ensureUserProfile(user);
                    showToast('Reconnected to cloud database.');
                  }
                } catch (err) {
                  if (isOfflineError(err)) {
                    setDbOffline(true);
                  }
                } finally {
                  setRetryingDb(false);
                }
              }}
              className="font-semibold text-amber-100 underline underline-offset-4 hover:text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {retryingDb ? 'Retrying...' : 'Retry Connection'}
            </button>
          </div>
        )}

        {/* Unverified email reminder (only for email/password accounts awaiting click) */}
        {!user.emailVerified && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
            <span>
              Please verify your email address ({user.email}) before saving inventory or sales
              changes to the cloud.
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await sendEmailVerification(user);
                  showToast('Verification link sent to your email.');
                } catch {
                  showToast('Please wait a minute before resending.', 'warn');
                }
              }}
              className="font-semibold text-amber-100 underline underline-offset-4 hover:text-white cursor-pointer whitespace-nowrap"
            >
              Resend Link
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {page === 'dashboard' && (
            <DashboardView
              items={items}
              sales={sales}
              profile={profile}
              currency={currency}
              loading={dataLoading}
              t={t}
              onNavigate={navigate}
              onOpenAddItem={() => {
                setEditingItem(null);
                setPage('inventory');
                setItemModalOpen(true);
              }}
              onOpenRecordSale={() => {
                setPage('sales');
                setSaleModalOpen(true);
              }}
              onSeedSampleData={handleSeed}
              seeding={seeding}
            />
          )}

          {page === 'inventory' && (
            <InventoryView
              items={items}
              currency={currency}
              defaultThreshold={profile?.defaultReorderThreshold ?? 10}
              loading={dataLoading}
              t={t}
              onCreate={handleCreateItem}
              onUpdate={handleUpdateItem}
              onAdjustQty={handleAdjustQty}
              onDelete={handleDeleteItem}
              onAddIndianItems={handleAddIndianItems}
              addingIndianItems={addingIndianItems}
              modalOpen={itemModalOpen}
              editingItem={editingItem}
              onOpenAdd={() => {
                setEditingItem(null);
                setItemModalOpen(true);
              }}
              onOpenEdit={(item) => {
                setEditingItem(item);
                setItemModalOpen(true);
              }}
              onCloseModal={() => {
                setItemModalOpen(false);
                setEditingItem(null);
              }}
            />
          )}

          {page === 'sales' && (
            <SalesView
              items={items}
              sales={sales}
              currency={currency}
              loading={dataLoading}
              modalOpen={saleModalOpen}
              onOpenModal={() => setSaleModalOpen(true)}
              onCloseModal={() => setSaleModalOpen(false)}
              onRecordSale={handleRecordSale}
              onDeleteSale={handleDeleteSale}
            />
          )}

          {page === 'alerts' && (
            <AlertsView
              items={items}
              alerts={alerts}
              profile={profile}
              t={t}
              emailConfigured={emailConfigured}
              emailError={emailError}
              onDismissEmailError={() => setEmailError(null)}
              onSendOutOfStockEmail={handleSendOutOfStockEmail}
              onSendTestEmail={handleSendTestEmail}
              onQuickRestock={handleAdjustQty}
              onResolveAlert={async (id) => {
                await resolveAlert(id);
                showToast('Alert marked as resolved.');
              }}
              onSavePreferences={async (input) => {
                if (!uid) return;
                await updateUserProfile(uid, input);
                showToast('Notification settings saved.');
              }}
            />
          )}

          {page === 'insights' && (
            <InsightsView
              items={items}
              sales={sales}
              currency={currency}
              onRestockItem={handleAdjustQty}
            />
          )}

          {page === 'settings' && (
            <SettingsView
              user={user}
              profile={profile}
              lang={lang}
              onChangeLang={handleChangeLang}
              t={t}
              onSaveProfile={async (input) => {
                if (!uid) return;
                await updateUserProfile(uid, input);
                showToast('Shop settings updated.');
              }}
            />
          )}

          {page === 'support' && (
            <SupportView
              tickets={tickets}
              onSubmitTicket={async (subject: string, category: TicketCategory, message: string) => {
                if (!uid) return;
                await createSupportTicket(uid, subject, category, message);
                showToast('Support request submitted.');
              }}
              onResolveTicket={async (id) => {
                await resolveSupportTicket(id);
                showToast('Ticket closed.');
              }}
            />
          )}
        </main>
      </div>

      {/* Transient toast feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg transition-opacity ${
            toast.kind === 'err'
              ? 'border-red-500/40 bg-[#1B1014] text-red-200'
              : toast.kind === 'warn'
                ? 'border-amber-500/40 bg-[#1A160D] text-amber-200'
                : 'border-emerald-500/35 bg-[#0D1A16] text-emerald-200'
          }`}
        >
          <span>{toast.msg}</span>
          {toast.actionHref && toast.actionLabel && (
            <a
              href={toast.actionHref}
              className="underline underline-offset-4 font-semibold text-white hover:text-emerald-200 whitespace-nowrap"
            >
              {toast.actionLabel}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StockSenseApp />
    </ErrorBoundary>
  );
}
