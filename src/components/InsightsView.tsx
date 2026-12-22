import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Download, PackagePlus } from 'lucide-react';
import {
  computeRestockRecommendations,
  type CurrencyCode,
  downloadCSV,
  formatCompactCurrency,
  formatCurrency,
  getDaysAgoISO,
  type InventoryItem,
  type SaleTransaction,
} from '../types/stock';

interface InsightsViewProps {
  items: InventoryItem[];
  sales: SaleTransaction[];
  currency: CurrencyCode;
  onRestockItem: (item: InventoryItem, targetQty: number) => Promise<void>;
}

export function InsightsView({ items, sales, currency, onRestockItem }: InsightsViewProps) {
  const [period, setPeriod] = useState<30 | 90 | 365>(30);
  const [busyId, setBusyId] = useState<string | null>(null);

  const report = useMemo(() => {
    const cutoff = getDaysAgoISO(period);
    const active = sales.filter((s) => s.saleDate >= cutoff);

    const revenue = active.reduce((acc, s) => acc + s.totalAmount, 0);
    const cost = active.reduce((acc, s) => acc + s.unitCost * s.quantity, 0);
    const profit = revenue - cost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const units = active.reduce((acc, s) => acc + s.quantity, 0);
    const aov = active.length > 0 ? revenue / active.length : 0;

    const productMap = new Map<
      string,
      { name: string; sku: string; units: number; revenue: number; profit: number }
    >();
    const categoryMap = new Map<string, { revenue: number; units: number }>();

    for (const s of active) {
      const p = productMap.get(s.itemId) || {
        name: s.itemName,
        sku: s.sku,
        units: 0,
        revenue: 0,
        profit: 0,
      };
      p.units += s.quantity;
      p.revenue += s.totalAmount;
      p.profit += s.totalAmount - s.unitCost * s.quantity;
      productMap.set(s.itemId, p);

      const c = categoryMap.get(s.category) || { revenue: 0, units: 0 };
      c.revenue += s.totalAmount;
      c.units += s.quantity;
      categoryMap.set(s.category, c);
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const categories = Array.from(categoryMap.entries())
      .map(([name, val]) => ({
        name,
        revenue: Math.round(val.revenue * 100) / 100,
        units: val.units,
        share: revenue > 0 ? (val.revenue / revenue) * 100 : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    return {
      revenue,
      profit,
      margin,
      units,
      aov,
      txCount: active.length,
      topProducts,
      categories,
    };
  }, [sales, period]);

  const recommendations = useMemo(
    () => computeRestockRecommendations(items, sales),
    [items, sales],
  );

  const urgentRecommendations = recommendations.filter((r) => r.urgency !== 'healthy');
  const totalEstimatedRestock = urgentRecommendations.reduce(
    (acc, r) => acc + r.estimatedCost,
    0,
  );

  const handleExportRestock = () => {
    downloadCSV(
      'stocksense-restock-plan.csv',
      [
        'SKU',
        'Product',
        'Urgency',
        'On Hand',
        '30d Sold',
        'Daily Velocity',
        'Days of Cover',
        'Suggested Order Qty',
        'Est. Cost',
      ],
      recommendations.map((r) => [
        r.item.sku,
        r.item.name,
        r.urgency,
        r.item.quantity,
        r.unitsSold30d,
        r.dailyVelocity.toFixed(2),
        r.daysOfCover === null ? 'N/A' : r.daysOfCover.toString(),
        r.suggestedOrderQty,
        r.estimatedCost.toFixed(2),
      ]),
    );
  };

  return (
    <div className="space-y-6">
      {/* Period Selector & KPI strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400">
          Performance metrics and purchasing recommendations calculated from your real sales ledger.
        </p>
        <div className="flex items-center gap-1 rounded-lg bg-[#0F1520] p-1 border border-white/[0.08]">
          {(
            [
              [30, '30 Days'],
              [90, '90 Days'],
              [365, '12 Months'],
            ] as const
          ).map(([days, label]) => (
            <button
              key={days}
              type="button"
              onClick={() => setPeriod(days)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                period === days ? 'bg-[#1A2334] text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <p className="text-xs font-medium text-gray-400">Gross Revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(report.revenue, currency)}
          </p>
          <p className="mt-1 text-xs text-gray-400 tabular-nums">{report.txCount} sales</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <p className="text-xs font-medium text-gray-400">Gross Profit &amp; Margin</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatCurrency(report.profit, currency)}
          </p>
          <p className="mt-1 text-xs text-gray-400 font-mono tabular-nums">
            {report.margin.toFixed(1)}% average margin
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <p className="text-xs font-medium text-gray-400">Average Sale Value</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(report.aov, currency)}
          </p>
          <p className="mt-1 text-xs text-gray-400 tabular-nums">{report.units} units moved</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-5">
          <p className="text-xs font-medium text-gray-400">Recommended Restock Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {formatCurrency(totalEstimatedRestock, currency)}
          </p>
          <p className="mt-1 text-xs text-gray-400 tabular-nums">
            {urgentRecommendations.length} SKU{urgentRecommendations.length === 1 ? '' : 's'} need attention
          </p>
        </div>
      </div>

      {/* Charts: Best Sellers + Category Share */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0F1520] p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">Best-Selling Products</h2>
            <p className="text-xs text-gray-400 mt-0.5">Top products by revenue over the selected period</p>
          </div>
          {report.topProducts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-14 text-xs text-gray-400">
              Record sales transactions to see your top-performing products.
            </div>
          ) : (
            <div className="h-64 w-full mt-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.topProducts.map((p) => ({
                    ...p,
                    shortName: p.name.length > 18 ? `${p.name.slice(0, 18)}…` : p.name,
                  }))}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                    tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={130}
                    tick={{ fill: '#D1D5DB', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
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
                    formatter={(val) => [formatCurrency(Number(val), currency), 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#10B981" radius={[0, 5, 5, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0F1520] p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">Category Breakdown</h2>
            <p className="text-xs text-gray-400 mt-0.5">Share of gross sales by category</p>
          </div>
          {report.categories.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-14 text-xs text-gray-400">
              No sales data available for this period.
            </div>
          ) : (
            <ul className="space-y-4 my-auto">
              {report.categories.map((cat) => (
                <li key={cat.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-gray-200">{cat.name}</span>
                    <span className="font-mono text-gray-400 tabular-nums">
                      {formatCurrency(cat.revenue, currency)} · {cat.share.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${Math.max(4, Math.min(100, cat.share))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Restocking Recommendations Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Restocking Recommendations
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Suggested order quantities based on 30-day sales velocity and reorder thresholds
            </p>
          </div>
          <button
            type="button"
            disabled={recommendations.length === 0}
            onClick={handleExportRestock}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090D14] px-3.5 py-1.5 text-xs font-medium text-gray-200 hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export Purchase Plan
          </button>
        </div>

        {recommendations.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400">
            Add inventory items to generate automated restocking recommendations.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-400 border-b border-white/[0.08] bg-[#0C111B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium text-right">On Hand</th>
                  <th className="px-4 py-3 font-medium text-right">30d Sold</th>
                  <th className="px-4 py-3 font-medium text-right">Days Cover</th>
                  <th className="px-4 py-3 font-medium text-right">Order Qty</th>
                  <th className="px-4 py-3 font-medium text-right">Est. Cost</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recommendations.map((rec) => {
                  const priorityColor =
                    rec.urgency === 'critical'
                      ? 'text-red-400'
                      : rec.urgency === 'soon'
                        ? 'text-amber-400'
                        : 'text-emerald-400';
                  const priorityLabel =
                    rec.urgency === 'critical'
                      ? 'Critical'
                      : rec.urgency === 'soon'
                        ? 'Reorder soon'
                        : 'Healthy';

                  return (
                    <tr key={rec.item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3.5 min-w-[230px]">
                        <p className="font-medium text-gray-100 leading-snug">{rec.item.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5 max-w-[300px]">{rec.reason}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`text-xs font-medium ${priorityColor}`}>
                          {priorityLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-gray-200 tabular-nums">
                        {rec.item.quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-gray-300 tabular-nums">
                        {rec.unitsSold30d}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-gray-300 tabular-nums whitespace-nowrap">
                        {rec.daysOfCover === null ? '—' : `${rec.daysOfCover}d`}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-white tabular-nums">
                        {rec.suggestedOrderQty > 0 ? `+${rec.suggestedOrderQty}` : '0'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-gray-300 tabular-nums whitespace-nowrap">
                        {rec.estimatedCost > 0 ? formatCurrency(rec.estimatedCost, currency) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {rec.suggestedOrderQty > 0 ? (
                          <button
                            type="button"
                            disabled={busyId === rec.item.id}
                            onClick={async () => {
                              setBusyId(rec.item.id);
                              try {
                                await onRestockItem(rec.item, rec.targetStock);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                          >
                            <PackagePlus className="h-3.5 w-3.5" />
                            Restock
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                            Covered <ArrowUpRight className="h-3 w-3" />
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
