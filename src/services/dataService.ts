import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isOfflineError, OperationType } from '../lib/firebase';
import {
  type AlertChannel,
  type CurrencyCode,
  DEFAULT_ALERT_EMAIL,
  type DigestFrequency,
  getDaysAgoISO,
  type InventoryItem,
  type InventoryItemInput,
  LIMITS,
  type SaleTransaction,
  type SaleTransactionInput,
  type TicketCategory,
  type UserProfile,
} from '../types/stock';

function clampString(val: string, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampNumber(val: number, minVal: number, maxVal: number, decimals = 2): number {
  const n = Number.isFinite(val) ? val : minVal;
  const clamped = Math.min(maxVal, Math.max(minVal, n));
  return decimals === 0 ? Math.round(clamped) : Math.round(clamped * 10 ** decimals) / 10 ** decimals;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const defaultName = clampString(
      user.displayName || user.email?.split('@')[0] || 'Shop Owner',
      LIMITS.DISPLAY_NAME_MAX,
    );
    const email = clampString(user.email || 'owner@stocksense.local', LIMITS.EMAIL_MAX);

    const profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
      uid: user.uid,
      displayName: defaultName || 'Shop Owner',
      email,
      shopName: clampString(`${defaultName.split(' ')[0]}'s Shop`, LIMITS.SHOP_NAME_MAX) || 'My Shop',
      currency: 'INR',
      alertEmail: DEFAULT_ALERT_EMAIL,
      alertPhone: '+91 ',
      emailAlertsEnabled: true,
      smsAlertsEnabled: false,
      digestFrequency: 'instant',
      defaultReorderThreshold: 10,
      sampleSeeded: false,
    };

    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return profile;
  } catch (error) {
    if (isOfflineError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ProfileUpdateInput {
  displayName: string;
  shopName: string;
  currency: CurrencyCode;
  alertEmail: string;
  alertPhone: string;
  emailAlertsEnabled: boolean;
  smsAlertsEnabled: boolean;
  digestFrequency: DigestFrequency;
  defaultReorderThreshold: number;
}

export async function updateUserProfile(uid: string, input: ProfileUpdateInput): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(input.displayName, LIMITS.DISPLAY_NAME_MAX) || 'Shop Owner',
      shopName: clampString(input.shopName, LIMITS.SHOP_NAME_MAX) || 'My Shop',
      currency: input.currency,
      alertEmail: clampString(input.alertEmail, LIMITS.EMAIL_MAX),
      alertPhone: clampString(input.alertPhone, LIMITS.PHONE_MAX),
      emailAlertsEnabled: Boolean(input.emailAlertsEnabled),
      smsAlertsEnabled: Boolean(input.smsAlertsEnabled),
      digestFrequency: input.digestFrequency,
      defaultReorderThreshold: clampNumber(
        input.defaultReorderThreshold,
        0,
        LIMITS.DEFAULT_THRESHOLD_MAX,
        0,
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createInventoryItem(
  uid: string,
  input: InventoryItemInput,
): Promise<string> {
  const ref = doc(collection(db, 'inventory'));
  const path = `inventory/${ref.id}`;
  try {
    const payload = {
      ownerId: uid,
      name: clampString(input.name, LIMITS.ITEM_NAME_MAX),
      sku: clampString(input.sku.toUpperCase(), LIMITS.SKU_MAX),
      category: clampString(input.category, LIMITS.CATEGORY_MAX) || 'Other',
      description: clampString(input.description, LIMITS.DESCRIPTION_MAX),
      quantity: clampNumber(input.quantity, 0, LIMITS.QUANTITY_MAX, 0),
      price: clampNumber(input.price, 0, LIMITS.PRICE_MAX, 2),
      costPrice: clampNumber(input.costPrice, 0, LIMITS.PRICE_MAX, 2),
      reorderThreshold: clampNumber(input.reorderThreshold, 0, LIMITS.THRESHOLD_MAX, 0),
      supplier: clampString(input.supplier, LIMITS.SUPPLIER_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInventoryItem(
  itemId: string,
  input: InventoryItemInput,
): Promise<void> {
  const path = `inventory/${itemId}`;
  try {
    await updateDoc(doc(db, 'inventory', itemId), {
      name: clampString(input.name, LIMITS.ITEM_NAME_MAX),
      sku: clampString(input.sku.toUpperCase(), LIMITS.SKU_MAX),
      category: clampString(input.category, LIMITS.CATEGORY_MAX) || 'Other',
      description: clampString(input.description, LIMITS.DESCRIPTION_MAX),
      quantity: clampNumber(input.quantity, 0, LIMITS.QUANTITY_MAX, 0),
      price: clampNumber(input.price, 0, LIMITS.PRICE_MAX, 2),
      costPrice: clampNumber(input.costPrice, 0, LIMITS.PRICE_MAX, 2),
      reorderThreshold: clampNumber(input.reorderThreshold, 0, LIMITS.THRESHOLD_MAX, 0),
      supplier: clampString(input.supplier, LIMITS.SUPPLIER_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustInventoryQuantity(
  uid: string,
  item: InventoryItem,
  newQuantity: number,
  profile?: UserProfile | null,
): Promise<{ becameOutOfStock: boolean }> {
  const safeQty = clampNumber(newQuantity, 0, LIMITS.QUANTITY_MAX, 0);
  const path = `inventory/${item.id}`;
  const becameOutOfStock = safeQty === 0 && item.quantity > 0;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'inventory', item.id), {
      quantity: safeQty,
      updatedAt: serverTimestamp(),
    });

    // Trigger automated alert if crossing into or dropping further below threshold
    if (safeQty <= item.reorderThreshold && safeQty < item.quantity) {
      const alertRef = doc(collection(db, 'alerts'));
      const channel: AlertChannel = profile?.smsAlertsEnabled
        ? 'sms_queued'
        : profile?.emailAlertsEnabled
          ? 'email_queued'
          : 'in_app';
      batch.set(alertRef, {
        ownerId: uid,
        itemId: item.id,
        itemName: clampString(item.name, LIMITS.ITEM_NAME_MAX),
        sku: clampString(item.sku, LIMITS.SKU_MAX),
        quantityAtAlert: safeQty,
        threshold: item.reorderThreshold,
        severity: safeQty === 0 ? 'critical' : 'low',
        channel,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { becameOutOfStock };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInventoryItem(itemId: string): Promise<void> {
  const path = `inventory/${itemId}`;
  try {
    await deleteDoc(doc(db, 'inventory', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordSaleTransaction(
  uid: string,
  item: InventoryItem,
  input: SaleTransactionInput,
  profile?: UserProfile | null,
): Promise<{ saleId: string; triggeredAlert: boolean; becameOutOfStock: boolean }> {
  const qty = clampNumber(input.quantity, 1, LIMITS.SALE_QTY_MAX, 0);
  if (qty > item.quantity) {
    throw new Error(`Only ${item.quantity} units of "${item.name}" are currently in stock.`);
  }

  const remainingQty = item.quantity - qty;
  const becameOutOfStock = remainingQty === 0 && item.quantity > 0;
  const unitPrice = clampNumber(item.price, 0, LIMITS.PRICE_MAX, 2);
  const unitCost = clampNumber(item.costPrice, 0, LIMITS.PRICE_MAX, 2);
  const totalAmount = clampNumber(qty * unitPrice, 0, 100000000, 2);
  const saleRef = doc(collection(db, 'sales'));
  const path = `sales/${saleRef.id}`;
  let triggeredAlert = false;

  try {
    const batch = writeBatch(db);

    batch.set(saleRef, {
      ownerId: uid,
      itemId: item.id,
      itemName: clampString(item.name, LIMITS.ITEM_NAME_MAX),
      sku: clampString(item.sku, LIMITS.SKU_MAX),
      category: clampString(item.category, LIMITS.CATEGORY_MAX),
      quantity: qty,
      unitPrice,
      unitCost,
      totalAmount,
      paymentMethod: input.paymentMethod,
      saleDate: input.saleDate,
      customerNote: clampString(input.customerNote, LIMITS.CUSTOMER_NOTE_MAX),
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'inventory', item.id), {
      quantity: remainingQty,
      updatedAt: serverTimestamp(),
    });

    if (remainingQty <= item.reorderThreshold) {
      triggeredAlert = true;
      const alertRef = doc(collection(db, 'alerts'));
      const channel: AlertChannel = profile?.smsAlertsEnabled
        ? 'sms_queued'
        : profile?.emailAlertsEnabled
          ? 'email_queued'
          : 'in_app';
      batch.set(alertRef, {
        ownerId: uid,
        itemId: item.id,
        itemName: clampString(item.name, LIMITS.ITEM_NAME_MAX),
        sku: clampString(item.sku, LIMITS.SKU_MAX),
        quantityAtAlert: remainingQty,
        threshold: item.reorderThreshold,
        severity: remainingQty === 0 ? 'critical' : 'low',
        channel,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { saleId: saleRef.id, triggeredAlert, becameOutOfStock };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSaleTransaction(
  sale: SaleTransaction,
  restoreStock: boolean,
  currentItem?: InventoryItem,
): Promise<void> {
  const path = `sales/${sale.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'sales', sale.id));
    if (restoreStock && currentItem) {
      batch.update(doc(db, 'inventory', currentItem.id), {
        quantity: clampNumber(currentItem.quantity + sale.quantity, 0, LIMITS.QUANTITY_MAX, 0),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resolveAlert(alertId: string): Promise<void> {
  const path = `alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'alerts', alertId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAlertLogForItem(
  uid: string,
  item: InventoryItem,
  profile?: UserProfile | null,
): Promise<void> {
  const ref = doc(collection(db, 'alerts'));
  const path = `alerts/${ref.id}`;
  const channel: AlertChannel = profile?.smsAlertsEnabled
    ? 'sms_queued'
    : profile?.emailAlertsEnabled
      ? 'email_queued'
      : 'in_app';
  try {
    await setDoc(ref, {
      ownerId: uid,
      itemId: item.id,
      itemName: clampString(item.name, LIMITS.ITEM_NAME_MAX),
      sku: clampString(item.sku, LIMITS.SKU_MAX),
      quantityAtAlert: item.quantity,
      threshold: item.reorderThreshold,
      severity: item.quantity === 0 ? 'critical' : 'low',
      channel,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createSupportTicket(
  uid: string,
  subject: string,
  category: TicketCategory,
  message: string,
): Promise<string> {
  const ref = doc(collection(db, 'supportTickets'));
  const path = `supportTickets/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      subject: clampString(subject, LIMITS.TICKET_SUBJECT_MAX),
      category,
      message: clampString(message, LIMITS.TICKET_MESSAGE_MAX),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveSupportTicket(ticketId: string): Promise<void> {
  const path = `supportTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const INDIAN_SAMPLE_ITEMS = [
  {
    name: 'India Gate Basmati Rice (5 kg)',
    sku: 'GRN-BGR-005',
    category: 'Staples & Grains',
    description: 'Aged long-grain basmati rice pack for daily family meals and biryani.',
    quantity: 34,
    price: 485,
    costPrice: 390,
    reorderThreshold: 12,
    supplier: 'KRBL Distributors, Delhi',
  },
  {
    name: 'Aashirvaad Chakki Atta (10 kg)',
    sku: 'GRN-ATA-010',
    category: 'Staples & Grains',
    description: 'Whole wheat stone-ground chakki atta for soft rotis.',
    quantity: 8,
    price: 465,
    costPrice: 385,
    reorderThreshold: 10,
    supplier: 'ITC Wholesale, Mumbai',
  },
  {
    name: 'Tata Tea Gold (500 g)',
    sku: 'TEA-TTG-500',
    category: 'Tea & Beverages',
    description: 'Assam CTC tea blended with gently rolled long leaves.',
    quantity: 26,
    price: 320,
    costPrice: 255,
    reorderThreshold: 10,
    supplier: 'Tata Consumer Hub, Kolkata',
  },
  {
    name: 'Amul Pure Ghee (1 L)',
    sku: 'DRY-AMG-001',
    category: 'Dairy & Ghee',
    description: 'Traditional clarified butter tin with rich aroma.',
    quantity: 0,
    price: 640,
    costPrice: 545,
    reorderThreshold: 6,
    supplier: 'Amul Dairy Depot, Anand',
  },
  {
    name: 'MDH Garam Masala (100 g)',
    sku: 'SPC-MDH-100',
    category: 'Spices & Masala',
    description: 'Signature blend of roasted whole Indian spices.',
    quantity: 18,
    price: 96,
    costPrice: 68,
    reorderThreshold: 12,
    supplier: 'Mahashian Supply, Delhi',
  },
  {
    name: 'Fortune Sunlite Oil (1 L Pouch)',
    sku: 'OIL-FRT-001',
    category: 'Oils & Condiments',
    description: 'Light refined sunflower cooking oil fortified with vitamins.',
    quantity: 6,
    price: 155,
    costPrice: 124,
    reorderThreshold: 10,
    supplier: 'Adani Wilmar Depot, Ahmedabad',
  },
];

/**
 * Explicit, one-time sample data seeding triggered ONLY by user button click.
 * Creates exactly 10 records (6 Indian SKUs + 4 sales) inside one atomic writeBatch.
 */
export async function seedSampleStoreData(uid: string): Promise<void> {
  const path = 'inventory (seed batch)';
  try {
    const batch = writeBatch(db);

    const createdRefs = INDIAN_SAMPLE_ITEMS.map((item) => {
      const ref = doc(collection(db, 'inventory'));
      batch.set(ref, {
        ownerId: uid,
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ref, item };
    });

    // 4 sample sales spanning the last 10 days (total 10 created docs)
    const sampleSales = [
      { idx: 0, qty: 4, method: 'UPI' as const, daysAgo: 1, note: 'Monthly ration order' },
      { idx: 2, qty: 5, method: 'Cash' as const, daysAgo: 2, note: 'Morning kirana walk-in' },
      { idx: 4, qty: 8, method: 'UPI' as const, daysAgo: 4, note: 'Local tiffin service' },
      { idx: 1, qty: 3, method: 'Bank Transfer' as const, daysAgo: 7, note: 'Apartment bulk order' },
    ];

    for (const s of sampleSales) {
      const { ref, item } = createdRefs[s.idx];
      const saleRef = doc(collection(db, 'sales'));
      batch.set(saleRef, {
        ownerId: uid,
        itemId: ref.id,
        itemName: item.name,
        sku: item.sku,
        category: item.category,
        quantity: s.qty,
        unitPrice: item.price,
        unitCost: item.costPrice,
        totalAmount: Math.round(s.qty * item.price * 100) / 100,
        paymentMethod: s.method,
        saleDate: getDaysAgoISO(s.daysAgo),
        customerNote: s.note,
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid), {
      sampleSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Adds the 6 Indian kirana starter items to an existing inventory on explicit user click.
 */
export async function addIndianStarterItems(uid: string): Promise<void> {
  const path = 'inventory (indian starter)';
  try {
    const batch = writeBatch(db);
    for (const item of INDIAN_SAMPLE_ITEMS) {
      const ref = doc(collection(db, 'inventory'));
      batch.set(ref, {
        ownerId: uid,
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface EmailDispatchResult {
  sent: boolean;
  configured: boolean;
  errorCode?: string;
  error?: string;
  message?: string;
}

export async function checkEmailServerStatus(idToken: string): Promise<boolean> {
  try {
    const resp = await fetch('/api/alerts/email-status', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

export async function sendOutOfStockEmail(
  idToken: string,
  params: {
    to: string;
    item?: InventoryItem;
    shopName: string;
    isTest?: boolean;
  },
): Promise<EmailDispatchResult> {
  const item = params.item;
  const threshold = item?.reorderThreshold ?? 0;
  const currentQty = item?.quantity ?? 0;
  const suggestedQty = Math.max(threshold * 2 - currentQty, threshold + 10, 1);
  try {
    const resp = await fetch('/api/alerts/out-of-stock-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        to: params.to,
        isTest: Boolean(params.isTest),
        itemName: item?.name || 'Test Alert',
        sku: item?.sku || 'TEST-EMAIL',
        shopName: params.shopName,
        supplier: item?.supplier || '',
        threshold,
        currentQty,
        suggestedQty,
      }),
    });
    const data = (await resp.json()) as EmailDispatchResult;
    return data;
  } catch {
    return {
      sent: false,
      configured: false,
      error: 'Could not reach the email alert server route.',
    };
  }
}

export function buildOutOfStockMailtoUrl(
  recipient: string,
  item: InventoryItem,
  shopName: string,
): string {
  const isOut = item.quantity <= 0;
  const suggestedQty = Math.max(item.reorderThreshold * 2 - item.quantity, item.reorderThreshold + 10, 1);
  const tag = isOut ? 'OUT OF STOCK' : 'LOW STOCK';
  const subject = `[${tag}] ${item.name} (${item.sku}) — ${shopName}`;
  const body = [
    `${tag} ALERT — ${shopName}`,
    '',
    `Product: ${item.name}`,
    `SKU: ${item.sku}`,
    `Current Stock: ${item.quantity} units`,
    `Reorder Threshold: ${item.reorderThreshold} units`,
    `Supplier: ${item.supplier || 'Not assigned'}`,
    `Suggested Reorder Qty: +${suggestedQty} units`,
    '',
    'Please restock this item soon to avoid lost sales.',
  ].join('\n');
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
