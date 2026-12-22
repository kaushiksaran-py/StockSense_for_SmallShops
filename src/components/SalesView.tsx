import { type FormEvent, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, X } from 'lucide-react';
import {
  type CurrencyCode,
  downloadCSV,
  formatCurrency,
  formatDisplayDate,
  getTodayISO,
  type InventoryItem,
  LIMITS,
  PAYMENT_METHODS,
  type PaymentMethod,
  type SaleTransaction,
  type SaleTransactionInput,
} from '../types/stock';

interface SalesViewProps {
  items: InventoryItem[];
  sales: SaleTransaction[];
  currency: CurrencyCode;
  loading: boolean;
  modalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onRecordSale: (item: InventoryItem, input: SaleTransactionInput) => Promise<void>;
  onDeleteSale: (sale: SaleTransaction, restoreStock: boolean) => Promise<void>;
}

export function SalesView({
  items,
  sales,
  currency,
  loading,
  modalOpen,
  onOpenModal,
  onCloseModal,
  onRecordSale,
  onDeleteSale,
}: SalesViewProps) {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [itemFilter, setItemFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [voidTarget, setVoidTarget] = useState<SaleTransaction | null>(null);
  const [restoreStock, setRestoreStock] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (methodFilter !== 'All' && s.paymentMethod !== methodFilter) return false;
      if (itemFilter !== 'All' && s.itemId !== itemFilter) return false;
      if (dateFrom && s.saleDate < dateFrom) return false;
      if (dateTo && s.saleDate > dateTo) return false;
      if (q) {
        return (
          s.itemName.toLowerCase().includes(q) ||
          s.sku.toLowerCase().includes(q) ||
          s.customerNote.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sales, search, methodFilter, itemFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    const revenue = filtered.reduce((acc, s) => acc + s.totalAmount, 0);
    const units = filtered.reduce((acc, s) => acc + s.quantity, 0);
    const cost = filtered.reduce((acc, s) => acc + s.unitCost * s.quantity, 0);
    return { revenue, units, profit: revenue - cost };
  }, [filtered]);

  const handleExport = () => {
    downloadCSV(
      'stocksense-sales.csv',
      ['Date', 'SKU', 'Item', 'Category', 'Quantity', 'Unit Price', 'Total', 'Payment Method', 'Note'],
      filtered.map((s) => [
        s.saleDate,
        s.sku,
        s.itemName,
        s.category,
        s.quantity,
        s.unitPrice.toFixed(2),
        s.totalAmount.toFixed(2),
        s.paymentMethod,
        s.customerNote,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Summary bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-4">
          <p className="text-xs font-medium text-gray-400">Filtered Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(totals.revenue, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-4">
          <p className="text-xs font-medium text-gray-400">Estimated Gross Profit</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatCurrency(totals.profit, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-4">
          <p className="text-xs font-medium text-gray-400">Units Sold</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {totals.units.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sales by item, SKU, or note..."
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] pl-9 pr-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by product"
              value={itemFilter}
              onChange={(e) => setItemFilter(e.target.value)}
              className="h-10 max-w-[200px] rounded-lg border border-white/10 bg-[#090D14] px-3 text-xs font-medium text-gray-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="All">All Products</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
              className="h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-xs font-medium text-gray-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="All">All Payments</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="h-10 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090D14] px-3.5 text-xs font-medium text-gray-200 hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
            <span>Date range:</span>
            <input
              type="date"
              aria-label="Start date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8 rounded border border-white/10 bg-[#090D14] px-2 text-xs text-gray-200 focus:border-emerald-500 focus:outline-none"
            />
            <span>to</span>
            <input
              type="date"
              aria-label="End date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8 rounded border border-white/10 bg-[#090D14] px-2 text-xs text-gray-200 focus:border-emerald-500 focus:outline-none"
            />
            {(dateFrom || dateTo || itemFilter !== 'All' || methodFilter !== 'All' || search) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                  setItemFilter('All');
                  setMethodFilter('All');
                  setSearch('');
                }}
                className="text-emerald-400 hover:text-emerald-300 cursor-pointer ml-1"
              >
                Clear filters
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 tabular-nums">
            {filtered.length} transaction{filtered.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Ledger */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-gray-200">
              {sales.length === 0 ? 'No sales recorded yet' : 'No matching sales transactions'}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {items.length === 0
                ? 'Add inventory items first so sales can automatically deduct stock.'
                : 'Log daily counter or wholesale sales to track revenue and trigger low-stock alerts.'}
            </p>
            {items.length > 0 && sales.length === 0 && (
              <button
                type="button"
                onClick={onOpenModal}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Record First Sale
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-400 border-b border-white/[0.08] bg-[#0C111B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Note</th>
                  <th className="px-4 py-3 font-medium text-right">Qty</th>
                  <th className="px-4 py-3 font-medium text-right">Unit Price</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-5 py-3 font-medium text-right">Void</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-gray-300 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(s.saleDate)}
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <p className="font-medium text-gray-100 leading-snug">{s.itemName}</p>
                      <p className="text-xs text-gray-500 font-mono">{s.sku} · {s.category}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-300 whitespace-nowrap">
                      {s.paymentMethod}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-400 max-w-[200px] truncate">
                      {s.customerNote || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-gray-200 tabular-nums">
                      {s.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-gray-400 tabular-nums whitespace-nowrap">
                      {formatCurrency(s.unitPrice, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatCurrency(s.totalAmount, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        aria-label={`Void sale of ${s.itemName}`}
                        onClick={() => {
                          setRestoreStock(true);
                          setVoidTarget(s);
                        }}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Sale Modal */}
      {modalOpen && (
        <RecordSaleModal
          items={items}
          currency={currency}
          onClose={onCloseModal}
          onSubmit={async (item, input) => {
            await onRecordSale(item, input);
            onCloseModal();
          }}
        />
      )}

      {/* Void Sale Confirmation */}
      {voidTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0F1520] p-6">
            <h3 className="font-display text-lg font-semibold text-white">Void sale transaction?</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              Remove the sale of{' '}
              <span className="text-gray-100 font-medium">
                {voidTarget.quantity}× {voidTarget.itemName}
              </span>{' '}
              ({formatCurrency(voidTarget.totalAmount, currency)}).
            </p>
            <label className="mt-4 flex items-center gap-2.5 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={restoreStock}
                onChange={(e) => setRestoreStock(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#090D14] accent-emerald-500"
              />
              Return {voidTarget.quantity} units back to inventory stock
            </label>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-white/[0.06] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = voidTarget;
                  const shouldRestore = restoreStock;
                  setVoidTarget(null);
                  await onDeleteSale(target, shouldRestore);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 cursor-pointer"
              >
                Void Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface RecordSaleModalProps {
  items: InventoryItem[];
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (item: InventoryItem, input: SaleTransactionInput) => Promise<void>;
}

function RecordSaleModal({ items, currency, onClose, onSubmit }: RecordSaleModalProps) {
  const availableItems = useMemo(() => items.filter((i) => i.quantity > 0), [items]);
  const [itemId, setItemId] = useState(availableItems[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [saleDate, setSaleDate] = useState(getTodayISO());
  const [customerNote, setCustomerNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedItem = items.find((i) => i.id === itemId);
  const totalPreview = selectedItem ? selectedItem.price * Math.max(0, quantity) : 0;
  const remainingAfter = selectedItem ? selectedItem.quantity - Math.max(0, quantity) : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedItem) {
      setError('Please select an in-stock product.');
      return;
    }
    if (quantity < 1 || quantity > selectedItem.quantity) {
      setError(`Quantity must be between 1 and ${selectedItem.quantity}.`);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(selectedItem, {
        itemId: selectedItem.id,
        quantity,
        paymentMethod,
        saleDate,
        customerNote,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record sale.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#0F1520]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <h3 className="font-display text-lg font-semibold text-white">Record Sale Transaction</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {availableItems.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-gray-300">No in-stock products available to sell.</p>
            <p className="mt-1 text-xs text-gray-400">
              Add a product or restock an existing SKU before logging a sale.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-200 hover:bg-white/[0.06] cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Product *</label>
              <select
                value={itemId}
                onChange={(e) => {
                  setItemId(e.target.value);
                  setQuantity(1);
                }}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
              >
                {availableItems.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.quantity} in stock · {formatCurrency(i.price, currency)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Quantity *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={selectedItem?.quantity || 1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Payment</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Sale Date</label>
                <input
                  type="date"
                  required
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                Customer / Order Note
              </label>
              <input
                type="text"
                maxLength={LIMITS.CUSTOMER_NOTE_MAX}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Optional receipt reference or customer note"
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {selectedItem && (
              <div className="rounded-lg border border-white/[0.08] bg-[#090D14] p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-gray-400">Stock after sale</p>
                  <p
                    className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                      remainingAfter <= 0
                        ? 'text-red-400'
                        : remainingAfter <= selectedItem.reorderThreshold
                          ? 'text-amber-400'
                          : 'text-gray-200'
                    }`}
                  >
                    {remainingAfter} units
                    {remainingAfter <= selectedItem.reorderThreshold ? ' (will trigger alert)' : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Total Sale</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
                    {formatCurrency(totalPreview, currency)}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-white/[0.06] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Recording...' : 'Complete Sale'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
