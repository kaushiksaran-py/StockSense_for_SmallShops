import { type FormEvent, useMemo, useState } from 'react';
import {
  Database,
  Download,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { TranslationKeys } from '../lib/i18n';
import {
  type CurrencyCode,
  DEFAULT_CATEGORIES,
  downloadCSV,
  formatCurrency,
  getStockStatus,
  type InventoryItem,
  type InventoryItemInput,
  LIMITS,
} from '../types/stock';

interface InventoryViewProps {
  items: InventoryItem[];
  currency: CurrencyCode;
  defaultThreshold: number;
  loading: boolean;
  t: TranslationKeys;
  onCreate: (input: InventoryItemInput) => Promise<void>;
  onUpdate: (id: string, input: InventoryItemInput) => Promise<void>;
  onAdjustQty: (item: InventoryItem, newQty: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAddIndianItems: () => Promise<void>;
  addingIndianItems: boolean;
  modalOpen: boolean;
  editingItem: InventoryItem | null;
  onOpenAdd: () => void;
  onOpenEdit: (item: InventoryItem) => void;
  onCloseModal: () => void;
}

type StatusFilter = 'all' | 'healthy' | 'low' | 'out';
type SortKey = 'name' | 'quantity' | 'price' | 'value';

const EMPTY_FORM: InventoryItemInput = {
  name: '',
  sku: '',
  category: 'Staples & Grains',
  description: '',
  quantity: 0,
  price: 0,
  costPrice: 0,
  reorderThreshold: 10,
  supplier: '',
};

export function InventoryView({
  items,
  currency,
  defaultThreshold,
  loading,
  t,
  onCreate,
  onUpdate,
  onAdjustQty,
  onDelete,
  onAddIndianItems,
  addingIndianItems,
  modalOpen,
  editingItem,
  onOpenAdd,
  onOpenEdit,
  onCloseModal,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(items.map((i) => i.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        const st = getStockStatus(item);
        if (statusFilter !== 'all' && st !== statusFilter) return false;
        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            item.sku.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.supplier.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortKey) {
          case 'quantity':
            return a.quantity - b.quantity;
          case 'price':
            return b.price - a.price;
          case 'value':
            return b.quantity * b.price - a.quantity * a.price;
          default:
            return a.name.localeCompare(b.name);
        }
      });
  }, [items, search, categoryFilter, statusFilter, sortKey]);

  const handleExport = () => {
    downloadCSV(
      'stocksense-inventory.csv',
      ['SKU', 'Name', 'Category', 'Quantity', 'Threshold', 'Cost Price', 'Selling Price', 'Retail Value', 'Supplier'],
      filtered.map((i) => [
        i.sku,
        i.name,
        i.category,
        i.quantity,
        i.reorderThreshold,
        i.costPrice.toFixed(2),
        i.price.toFixed(2),
        (i.quantity * i.price).toFixed(2),
        i.supplier,
      ]),
    );
  };

  const handleStep = async (item: InventoryItem, delta: number) => {
    const next = Math.max(0, item.quantity + delta);
    if (next === item.quantity) return;
    setBusyId(item.id);
    try {
      await onAdjustQty(item, next);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#0F1520] p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item name, SKU, description, or supplier..."
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] pl-9 pr-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-xs font-medium text-gray-200 focus:border-emerald-500 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort items"
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-xs font-medium text-gray-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="name">Sort: Name (A–Z)</option>
              <option value="quantity">Sort: Lowest Stock</option>
              <option value="price">Sort: Highest Price</option>
              <option value="value">Sort: Highest Value</option>
            </select>

            <button
              type="button"
              onClick={onAddIndianItems}
              disabled={addingIndianItems}
              className="h-10 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" />
              {addingIndianItems ? 'Adding...' : 'Add Indian Pack'}
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="h-10 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090D14] px-3.5 text-xs font-medium text-gray-200 hover:bg-white/[0.06] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {t.exportCsv}
            </button>
          </div>
        </div>

        {/* Status segmented filter + summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-1 rounded-lg bg-[#090D14] p-1 border border-white/[0.06]">
            {(
              [
                ['all', t.statusAll],
                ['healthy', t.statusInStock],
                ['low', t.statusLowStock],
                ['out', t.statusOutOfStock],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-[#1A2334] text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-xs text-gray-400 tabular-nums">
            Showing {filtered.length} of {items.length} products
          </p>
        </div>
      </div>

      {/* Data Grid */}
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
              {items.length === 0 ? 'No inventory items yet' : 'No matching items found'}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {items.length === 0
                ? 'Add products with pricing and reorder thresholds to start tracking stock.'
                : 'Try adjusting your search query or status filter.'}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Product
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-400 border-b border-white/[0.08] bg-[#0C111B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Stock</th>
                  <th className="px-4 py-3 font-medium text-right">Cost</th>
                  <th className="px-4 py-3 font-medium text-right">Price</th>
                  <th className="px-4 py-3 font-medium text-right">Value</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((item) => {
                  const status = getStockStatus(item);
                  const statusLabel =
                    status === 'out'
                      ? 'Out of stock'
                      : status === 'low'
                        ? 'Low stock'
                        : 'In stock';
                  const statusColor =
                    status === 'out'
                      ? 'text-red-400'
                      : status === 'low'
                        ? 'text-amber-400'
                        : 'text-emerald-400';

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3.5 min-w-[220px]">
                        <p className="font-medium text-gray-100 leading-snug">{item.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[300px]">
                          {item.category}
                          {item.supplier ? ` · ${item.supplier}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-gray-300 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`text-xs font-medium ${statusColor}`}>{statusLabel}</span>
                        <span className="block text-[11px] text-gray-500 font-mono tabular-nums">
                          Min {item.reorderThreshold}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.name}`}
                            disabled={busyId === item.id || item.quantity <= 0}
                            onClick={() => handleStep(item, -1)}
                            className="h-7 w-7 rounded border border-white/10 bg-[#090D14] flex items-center justify-center text-gray-300 hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-10 text-center font-mono text-sm font-medium text-white tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.name}`}
                            disabled={busyId === item.id}
                            onClick={() => handleStep(item, 1)}
                            className="h-7 w-7 rounded border border-white/10 bg-[#090D14] flex items-center justify-center text-gray-300 hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-gray-400 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.costPrice, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm text-gray-100 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.price, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-gray-300 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.quantity * item.price, currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => onOpenEdit(item)}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => setDeleteTarget(item)}
                            className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {modalOpen && (
        <InventoryItemModal
          editingItem={editingItem}
          defaultThreshold={defaultThreshold}
          onClose={onCloseModal}
          onSave={async (data) => {
            if (editingItem) {
              await onUpdate(editingItem.id, data);
            } else {
              await onCreate(data);
            }
            onCloseModal();
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0F1520] p-6">
            <h3 className="font-display text-lg font-semibold text-white">Delete product?</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              This will permanently remove <span className="text-gray-100 font-medium">{deleteTarget.name}</span>{' '}
              ({deleteTarget.sku}) from your inventory list. Historical sales records remain intact.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-white/[0.06] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = deleteTarget.id;
                  setDeleteTarget(null);
                  await onDelete(id);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 cursor-pointer"
              >
                Delete Item
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ModalProps {
  editingItem: InventoryItem | null;
  defaultThreshold: number;
  onClose: () => void;
  onSave: (data: InventoryItemInput) => Promise<void>;
}

function InventoryItemModal({ editingItem, defaultThreshold, onClose, onSave }: ModalProps) {
  const [form, setForm] = useState<InventoryItemInput>(() =>
    editingItem
      ? {
          name: editingItem.name,
          sku: editingItem.sku,
          category: editingItem.category,
          description: editingItem.description,
          quantity: editingItem.quantity,
          price: editingItem.price,
          costPrice: editingItem.costPrice,
          reorderThreshold: editingItem.reorderThreshold,
          supplier: editingItem.supplier,
        }
      : { ...EMPTY_FORM, reorderThreshold: defaultThreshold },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim() || !form.sku.trim()) {
      setError('Product name and SKU are required.');
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/10 bg-[#0F1520] my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <h3 className="font-display text-lg font-semibold text-white">
            {editingItem ? 'Edit Product' : 'Add Inventory Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Item Name *</label>
              <input
                type="text"
                required
                maxLength={LIMITS.ITEM_NAME_MAX}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Ceramic Pour-Over Dripper"
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">SKU *</label>
              <input
                type="text"
                required
                maxLength={LIMITS.SKU_MAX}
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                placeholder="ACC-DRP-01"
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Category</label>
              <input
                list="stocksense-categories"
                maxLength={LIMITS.CATEGORY_MAX}
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
              />
              <datalist id="stocksense-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Supplier</label>
              <input
                type="text"
                maxLength={LIMITS.SUPPLIER_MAX}
                value={form.supplier}
                onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))}
                placeholder="Optional supplier name"
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              maxLength={LIMITS.DESCRIPTION_MAX}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short notes about variant, pack size, or storage location"
              className="w-full rounded-lg border border-white/10 bg-[#090D14] px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Quantity *</label>
              <input
                type="number"
                required
                min={0}
                max={LIMITS.QUANTITY_MAX}
                step={1}
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Reorder Min *</label>
              <input
                type="number"
                required
                min={0}
                max={LIMITS.THRESHOLD_MAX}
                step={1}
                value={form.reorderThreshold}
                onChange={(e) =>
                  setForm((p) => ({ ...p, reorderThreshold: Number(e.target.value) }))
                }
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Unit Cost</label>
              <input
                type="number"
                min={0}
                max={LIMITS.PRICE_MAX}
                step="0.01"
                value={form.costPrice}
                onChange={(e) => setForm((p) => ({ ...p, costPrice: Number(e.target.value) }))}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Sell Price *</label>
              <input
                type="number"
                required
                min={0}
                max={LIMITS.PRICE_MAX}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
                className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 font-mono text-sm text-gray-100 tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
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
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
