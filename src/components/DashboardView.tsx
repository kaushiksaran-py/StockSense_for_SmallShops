import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  DollarSign,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type { TranslationKeys } from '../lib/i18n';
import {
  type CurrencyCode,
  formatCompactCurrency,
  formatCurrency,
  formatDisplayDate,
  formatShortDate,
  getDaysAgoISO,
  getStockStatus,
  getTodayISO,
  type InventoryItem,
  type NavPage,
  PAYMENT_METHODS,
  type SaleTransaction,
  type UserProfile,
} from '../types/stock';

interface DashboardViewProps {
  items: InventoryItem[];
  sales: SaleTransaction[];
  profile: UserProfile | null;
  currency: CurrencyCode;
  loading: boolean;
  t: TranslationKeys;
  onNavigate: (page: NavPage) => void;
  onOpenAddItem: () => void;
  onOpenRecordSale: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

export function DashboardView({
  items,
  sales,
  profile,
  currency,
  loading,
  t,
  onNavigate,
  onOpenAddItem,
  onOpenRecordSale,
  onSeedSampleData,
  seeding,
}: DashboardViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);

  const metrics = useMemo(() => {
    const today = getTodayISO();
    const cutoff = getDaysAgoISO(rangeDays - 1);

    const totalUnits = items.reduce((acc, i) => acc + i.quantity, 0);
    const inventoryValue = items.reduce((acc, i) => acc + i.quantity * i.price, 0);
    const inventoryCost = items.reduce((acc, i) => acc + i.quantity * i.costPrice, 0);
    const lowStockItems = items.filter((i) => getStockStatus(i) !== 'healthy');
    const outOfStockCount = items.filter((i) => i.quantity <= 0).length;

    const todaySales = sales.filter((s) => s.saleDate === today);
    const todayRevenue = todaySales.reduce((acc, s) => acc + s.totalAmount, 0);

    const rangeSales = sales.filter((s) => s.saleDate >= cutoff);
    const rangeRevenue = rangeSales.reduce((acc, s) => acc + s.totalAmount, 0);
    const rangeUnits = rangeSales.reduce((acc, s) => acc + s.quantity, 0);

    return {
      totalUnits,
      inventoryValue,
      inventoryCost,
      lowStockItems,
      outOfStockCount,
      todayRevenue,
      todayCount: todaySales.length,
      rangeRevenue,
      rangeUnits,
      rangeCount: rangeSales.length,
    };
  }, [items, sales, rangeDays]);

  const trendData = useMemo(() => {
    const map = new Map<string, { revenue: number; units: number }>();
    const buckets = rangeDays <= 14 ? rangeDays : rangeDays === 30 ? 30 : 30;
    const step = rangeDays === 90 ? 3 : 1;

    for (let i = rangeDays - 1; i >= 0; i -= step) {
      const iso = getDaysAgoISO(i);
      map.set(iso, { revenue: 0, units: 0 });
    }

    const keys = Array.from(map.keys()).sort();
    for (const s of sales) {
      if (s.saleDate < keys[0]) continue;
      if (step === 1) {
        const cur = map.get(s.saleDate);
        if (cur) {
          cur.revenue += s.totalAmount;
          cur.units += s.quantity;
        }
      } else {
        // Assign to nearest bucket <= saleDate
        let target = keys[0];
        for (const k of keys) {
          if (k <= s.saleDate) target = k;
          else break;
        }
        const cur = map.get(target);
        if (cur) {
          cur.revenue += s.totalAmount;
          cur.units += s.quantity;
        }
      }
    }

    return keys.slice(-buckets).map((date) => ({
      date,
      label: formatShortDate(date),
      revenue: Math.round((map.get(date)?.revenue || 0) * 100) / 100,
      units: map.get(date)?.units || 0,
    }));
  }, [sales, rangeDays]);

  const paymentData = useMemo(() => {
    const cutoff = getDaysAgoISO(rangeDays - 1);
    const sums = new Map<string, number>();
    for (const pm of PAYMENT_METHODS) sums.set(pm, 0);
    for (const s of sales) {
      if (s.saleDate >= cutoff) {
        sums.set(s.paymentMethod, (sums.get(s.paymentMethod) || 0) + s.totalAmount);
      }
    }
    return PAYMENT_METHODS.map((method) => ({
      method: method === 'Digital Wallet' ? 'Wallet' : method === 'Bank Transfer' ? 'Transfer' : method,
      fullMethod: method,
      amount: Math.round((sums.get(method) || 0) * 100) / 100,
    }));
  }, [sales, rangeDays]);

  const recentSales = sales.slice(0, 6);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 rounded-xl bg-[#0F1520] border border-white/[0.06]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 h-80 rounded-xl bg-[#0F1520] border border-white/[0.06]" />
          <div className="lg:col-span-4 h-80 rounded-xl bg-[#0F1520] border border-white/[0.06]" />
        </div>
      </div>
    );
  }

  // Empty state onboarding for a brand-new shop
  if (items.length === 0 && sales.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
          <Package className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-white tracking-tight">
          {t.welcomeTitle} {profile?.shopName || 'StockSense'}
        </h2>
        <p className="mt-2.5 text-sm text-gray-400 leading-relaxed max-w-md mx-auto">
          {t.welcomeSubtitle}
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAddItem}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t.addProduct}
          </button>
          {!profile?.sampleSeeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleData}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-gray-200 hover:bg-white/[0.08] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="h-4 w-4 text-emerald-400" />
              {seeding ? 'Loading...' : t.loadIndianSample}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-gray-400">
            <span>{t.revenue} ({rangeDays}d)</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums tracking-tight">
            {formatCurrency(metrics.rangeRevenue, currency)}
          </p>
          <p className="mt-1.5 text-xs text-gray-400 tabular-nums">
            {metrics.rangeUnits} units · {metrics.rangeCount} transactions
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-gray-400">
            <span>{t.todaysSales}</span>
            <ShoppingBag className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums tracking-tight">
            {formatCurrency(metrics.todayRevenue, currency)}
          </p>
          <p className="mt-1.5 text-xs text-gray-400 tabular-nums">
            {metrics.todayCount === 0
              ? 'No sales logged yet today'
              : `${metrics.todayCount} transaction${metrics.todayCount === 1 ? '' : 's'} today`}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-gray-400">
            <span>{t.inventoryValue}</span>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums tracking-tight">
            {formatCurrency(metrics.inventoryValue, currency)}
          </p>
          <p className="mt-1.5 text-xs text-gray-400 tabular-nums">
            {items.length} SKUs · {metrics.totalUnits.toLocaleString('en-IN')} units on hand
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className="text-left rounded-xl border border-white/[0.08] bg-[#0F1520] p-5 hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-gray-400">
            <span>{t.lowStockAlerts}</span>
            <AlertTriangle
              className={`h-4 w-4 ${metrics.lowStockItems.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}
            />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums tracking-tight">
            {metrics.lowStockItems.length}
          </p>
          <p className="mt-1.5 text-xs text-gray-400 tabular-nums">
            {metrics.lowStockItems.length === 0
              ? 'All SKUs above reorder threshold'
              : `${metrics.outOfStockCount} out of stock · View alerts`}
          </p>
        </button>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#0F1520] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Sales Performance</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Daily gross revenue over the last {rangeDays} days
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#090D14] p-1 border border-white/[0.06]">
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    rangeDays === days
                      ? 'bg-[#1A2334] text-white'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151C2A',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#F3F4F6',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [formatCurrency(Number(value), currency), 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#revGradient)"
                  activeDot={{ r: 4, fill: '#10B981', stroke: '#090D14', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#0F1520] p-5 flex flex-col">
          <div className="mb-5">
            <h2 className="font-display text-base font-semibold text-white">By Payment Method</h2>
            <p className="text-xs text-gray-400 mt-0.5">Revenue mix ({rangeDays}d)</p>
          </div>
          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentData} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="method"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#151C2A',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#F3F4F6',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [formatCurrency(Number(value), currency), 'Revenue']}
                />
                <Bar dataKey="amount" fill="#38BDF8" radius={[5, 5, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom row: Recent Sales + Low Stock Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Recent Sales</h2>
              <p className="text-xs text-gray-400 mt-0.5">Latest recorded transactions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-gray-400">No sales transactions recorded yet.</p>
              <button
                type="button"
                onClick={onOpenRecordSale}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Record First Sale
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-gray-400 border-b border-white/[0.06]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium text-right">Qty</th>
                    <th className="px-5 py-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {recentSales.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3 text-gray-100 font-medium max-w-[200px] truncate">
                        {s.itemName}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {s.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 font-mono tabular-nums whitespace-nowrap">
                        {formatDisplayDate(s.saleDate)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-gray-300 tabular-nums">
                        {s.quantity}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-emerald-400 font-medium tabular-nums whitespace-nowrap">
                        {formatCurrency(s.totalAmount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Low Stock Watchlist</h2>
              <p className="text-xs text-gray-400 mt-0.5">Items at or below reorder threshold</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {metrics.lowStockItems.length === 0 ? (
            <div className="p-8 text-center my-auto">
              <p className="text-sm font-medium text-emerald-400">Stock levels look healthy</p>
              <p className="mt-1 text-xs text-gray-400">
                Every tracked SKU is currently above its reorder threshold.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {metrics.lowStockItems.slice(0, 6).map((item) => {
                const isOut = item.quantity <= 0;
                return (
                  <li
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-100 truncate">{item.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5 font-mono tabular-nums">
                        {item.sku} · Threshold {item.reorderThreshold}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isOut ? 'text-red-400' : 'text-amber-400'
                        }`}
                      >
                        {item.quantity} left
                      </p>
                      <p className={`text-[11px] font-medium ${isOut ? 'text-red-400' : 'text-amber-400'}`}>
                        {isOut ? 'Out of stock' : 'Low stock'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
