import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' | 'JPY';
export type DigestFrequency = 'instant' | 'daily' | 'weekly';
export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Bank Transfer' | 'Digital Wallet';
export type AlertSeverity = 'low' | 'critical';
export type AlertChannel = 'in_app' | 'email_queued' | 'sms_queued';
export type AlertStatus = 'active' | 'resolved';
export type TicketCategory =
  | 'Inventory'
  | 'Sales'
  | 'Alerts'
  | 'Account'
  | 'Feature Request'
  | 'Bug Report';
export type TicketStatus = 'open' | 'in_progress' | 'resolved';

export type NavPage =
  | 'dashboard'
  | 'inventory'
  | 'sales'
  | 'alerts'
  | 'insights'
  | 'settings'
  | 'support';

// Verbatim validation bounds synced with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 160,
  SHOP_NAME_MAX: 100,
  PHONE_MAX: 32,
  ITEM_NAME_MAX: 120,
  SKU_MAX: 40,
  CATEGORY_MAX: 60,
  DESCRIPTION_MAX: 600,
  SUPPLIER_MAX: 120,
  CUSTOMER_NOTE_MAX: 300,
  TICKET_SUBJECT_MIN: 3,
  TICKET_SUBJECT_MAX: 140,
  TICKET_MESSAGE_MIN: 10,
  TICKET_MESSAGE_MAX: 2000,
  QUANTITY_MAX: 1000000,
  SALE_QTY_MAX: 100000,
  PRICE_MAX: 1000000,
  THRESHOLD_MAX: 100000,
  DEFAULT_THRESHOLD_MAX: 10000,
} as const;

export const DEFAULT_CURRENCY: CurrencyCode = 'INR';
export const DEFAULT_COUNTRY_CODE = '+91';
export const DEFAULT_ALERT_EMAIL = 'kaushiksarank@gmail.com';

export const COUNTRY_CODES: { code: string; label: string; country: string }[] = [
  { code: '+91', label: 'IN (+91)', country: 'India' },
  { code: '+1', label: 'US/CA (+1)', country: 'United States / Canada' },
  { code: '+44', label: 'UK (+44)', country: 'United Kingdom' },
  { code: '+971', label: 'AE (+971)', country: 'UAE' },
  { code: '+65', label: 'SG (+65)', country: 'Singapore' },
  { code: '+61', label: 'AU (+61)', country: 'Australia' },
];

export const CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'INR', label: 'Indian Rupee (₹)', symbol: '₹' },
  { code: 'USD', label: 'US Dollar ($)', symbol: '$' },
  { code: 'EUR', label: 'Euro (€)', symbol: '€' },
  { code: 'GBP', label: 'British Pound (£)', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar (CA$)', symbol: 'CA$' },
  { code: 'AUD', label: 'Australian Dollar (A$)', symbol: 'A$' },
  { code: 'JPY', label: 'Japanese Yen (¥)', symbol: '¥' },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Card',
  'Bank Transfer',
  'Digital Wallet',
];

export const TICKET_CATEGORIES: TicketCategory[] = [
  'Inventory',
  'Sales',
  'Alerts',
  'Account',
  'Feature Request',
  'Bug Report',
];

export const DEFAULT_CATEGORIES = [
  'Staples & Grains',
  'Spices & Masala',
  'Tea & Beverages',
  'Dairy & Ghee',
  'Oils & Condiments',
  'Snacks & Sweets',
  'Personal Care',
  'Pooja Essentials',
  'Packaging',
  'Other',
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  shopName: string;
  currency: CurrencyCode;
  alertEmail: string;
  alertPhone: string;
  emailAlertsEnabled: boolean;
  smsAlertsEnabled: boolean;
  digestFrequency: DigestFrequency;
  defaultReorderThreshold: number;
  sampleSeeded: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  quantity: number;
  price: number;
  costPrice: number;
  reorderThreshold: number;
  supplier: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InventoryItemInput {
  name: string;
  sku: string;
  category: string;
  description: string;
  quantity: number;
  price: number;
  costPrice: number;
  reorderThreshold: number;
  supplier: string;
}

export interface SaleTransaction {
  id: string;
  ownerId: string;
  itemId: string;
  itemName: string;
  sku: string;
  category: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  saleDate: string; // YYYY-MM-DD
  customerNote: string;
  createdAt?: Timestamp | null;
}

export interface SaleTransactionInput {
  itemId: string;
  quantity: number;
  paymentMethod: PaymentMethod;
  saleDate: string;
  customerNote: string;
}

export interface StockAlert {
  id: string;
  ownerId: string;
  itemId: string;
  itemName: string;
  sku: string;
  quantityAtAlert: number;
  threshold: number;
  severity: AlertSeverity;
  channel: AlertChannel;
  status: AlertStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SupportTicket {
  id: string;
  ownerId: string;
  subject: string;
  category: TicketCategory;
  message: string;
  status: TicketStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RestockRecommendation {
  item: InventoryItem;
  unitsSold30d: number;
  revenue30d: number;
  dailyVelocity: number;
  daysOfCover: number | null;
  targetStock: number;
  suggestedOrderQty: number;
  estimatedCost: number;
  urgency: 'critical' | 'soon' | 'healthy';
  reason: string;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return currency === 'INR' ? `₹${amount.toFixed(2)}` : `$${amount.toFixed(2)}`;
  }
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      notation: Math.abs(amount) >= 10000 ? 'compact' : 'standard',
      maximumFractionDigits: Math.abs(amount) >= 10000 ? 1 : 0,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return currency === 'INR' ? `₹${Math.round(amount)}` : `$${Math.round(amount)}`;
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

export function getStockStatus(item: InventoryItem): 'out' | 'low' | 'healthy' {
  if (item.quantity <= 0) return 'out';
  if (item.quantity <= item.reorderThreshold) return 'low';
  return 'healthy';
}

export function computeRestockRecommendations(
  items: InventoryItem[],
  sales: SaleTransaction[],
): RestockRecommendation[] {
  const cutoff30 = getDaysAgoISO(30);
  const statsByItem = new Map<string, { units: number; revenue: number }>();

  for (const s of sales) {
    if (s.saleDate >= cutoff30) {
      const prev = statsByItem.get(s.itemId) || { units: 0, revenue: 0 };
      prev.units += s.quantity;
      prev.revenue += s.totalAmount;
      statsByItem.set(s.itemId, prev);
    }
  }

  return items
    .map((item) => {
      const stat = statsByItem.get(item.id) || { units: 0, revenue: 0 };
      const dailyVelocity = stat.units / 30;
      const daysOfCover =
        dailyVelocity > 0 ? Math.max(0, Math.round((item.quantity / dailyVelocity) * 10) / 10) : null;

      // Target: cover 30 days of demand or 2x reorder threshold, whichever is greater
      const velocityTarget = Math.ceil(dailyVelocity * 30);
      const thresholdTarget = Math.max(item.reorderThreshold * 2, item.reorderThreshold + 10);
      const targetStock = Math.max(velocityTarget, thresholdTarget);
      const suggestedOrderQty = Math.max(0, targetStock - item.quantity);
      const estimatedCost = suggestedOrderQty * (item.costPrice || item.price * 0.55);

      let urgency: 'critical' | 'soon' | 'healthy' = 'healthy';
      let reason = 'Stock comfortably exceeds demand and reorder threshold.';

      if (item.quantity <= 0) {
        urgency = 'critical';
        reason = 'Out of stock. Immediate restock required to avoid lost sales.';
      } else if (item.quantity <= item.reorderThreshold) {
        urgency = 'critical';
        reason = `At or below reorder threshold (${item.reorderThreshold} units).`;
      } else if (daysOfCover !== null && daysOfCover <= 10) {
        urgency = 'soon';
        reason = `At current pace (${dailyVelocity.toFixed(1)}/day), stock runs out in ~${daysOfCover} days.`;
      } else if (item.quantity <= item.reorderThreshold * 1.4 && stat.units > 0) {
        urgency = 'soon';
        reason = 'Approaching reorder point with active sales velocity.';
      }

      return {
        item,
        unitsSold30d: stat.units,
        revenue30d: stat.revenue,
        dailyVelocity,
        daysOfCover,
        targetStock,
        suggestedOrderQty: urgency === 'healthy' ? 0 : suggestedOrderQty,
        estimatedCost: urgency === 'healthy' ? 0 : estimatedCost,
        urgency,
        reason,
      };
    })
    .sort((a, b) => {
      const rank = { critical: 0, soon: 1, healthy: 2 };
      if (rank[a.urgency] !== rank[b.urgency]) return rank[a.urgency] - rank[b.urgency];
      return b.revenue30d - a.revenue30d;
    });
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded');
}
