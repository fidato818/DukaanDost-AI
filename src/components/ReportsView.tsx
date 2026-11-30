import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, ClipboardList, MessageCircle, TrendingUp } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import {
  commitAgentAction,
  formatPkr,
  formatPktTime,
  getPakistanDateKey,
} from '../services/firestoreService';
import { useAppSelector } from '../store';

export const ReportsView: React.FC = () => {
  const { dir } = useLanguage();
  const uid = useAppSelector((s) => s.auth.uid);
  const products = useAppSelector((s) => s.inventory.products);
  const {
    customers,
    sales,
    purchases,
    udhaarLedger,
    auditLogs,
    dailyClosings,
  } = useAppSelector((s) => s.transactions);

  const [closingBusy, setClosingBusy] = useState(false);
  const [closingMsg, setClosingMsg] = useState<string | null>(null);

  const todayKey = getPakistanDateKey();

  const metrics = useMemo(() => {
    const todaySales = sales.filter(
      (s) => s.createdAt && getPakistanDateKey(new Date(s.createdAt)) === todayKey
    );
    const totalSalesPkr = todaySales.reduce((acc, s) => acc + s.totalAmountPkr, 0);
    const cashSalesPkr = todaySales.reduce((acc, s) => acc + s.paidAmountPkr, 0);
    const udhaarSalesPkr = todaySales.reduce((acc, s) => acc + s.creditAmountPkr, 0);
    const estimatedGrossProfitPkr = todaySales.reduce((acc, s) => acc + s.estimatedProfitPkr, 0);
    const repaymentsCollectedPkr = udhaarLedger
      .filter(
        (u) =>
          u.type === 'repayment_received' &&
          u.createdAt &&
          getPakistanDateKey(new Date(u.createdAt)) === todayKey
      )
      .reduce((acc, u) => acc + u.amountPkr, 0);
    const totalPurchasesPkr = purchases
      .filter(
        (p) =>
          p.status === 'confirmed' &&
          p.createdAt &&
          getPakistanDateKey(new Date(p.createdAt)) === todayKey
      )
      .reduce((acc, p) => acc + p.totalAmountPkr, 0);
    const outstandingUdhaarTotalPkr = customers.reduce(
      (acc, c) => acc + c.outstandingBalancePkr,
      0
    );
    const lowStockCount = products.filter((p) => p.stockQty <= p.reorderLevel).length;

    const itemVelocity = new Map<string, { name: string; qty: number; rev: number }>();
    for (const s of sales) {
      for (const item of s.items) {
        const cur = itemVelocity.get(item.productId) || {
          name: item.productName,
          qty: 0,
          rev: 0,
        };
        cur.qty += item.quantity;
        cur.rev += item.lineTotalPkr;
        itemVelocity.set(item.productId, cur);
      }
    }
    const topItems = Array.from(itemVelocity.values())
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 5);

    // Build last 7 days chart trend from sales
    const dayMap = new Map<string, { sales: number; profit: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = getPakistanDateKey(d);
      dayMap.set(k, { sales: 0, profit: 0 });
    }

    for (const s of sales) {
      if (!s.createdAt) continue;
      const k = getPakistanDateKey(new Date(s.createdAt));
      if (dayMap.has(k)) {
        const cur = dayMap.get(k)!;
        cur.sales += s.totalAmountPkr;
        cur.profit += s.estimatedProfitPkr;
      }
    }

    const chartDays = Array.from(dayMap.entries()).map(([date, val]) => ({
      date: date.slice(5), // MM-DD
      sales: val.sales,
      profit: val.profit,
    }));

    return {
      totalSalesPkr,
      cashSalesPkr,
      udhaarSalesPkr,
      repaymentsCollectedPkr,
      totalPurchasesPkr,
      estimatedGrossProfitPkr,
      outstandingUdhaarTotalPkr,
      lowStockCount,
      topItems,
      chartDays,
    };
  }, [sales, purchases, udhaarLedger, customers, products, todayKey]);

  const handleRunDailyClosing = async () => {
    if (!uid) return;
    setClosingBusy(true);
    setClosingMsg(null);
    try {
      const res = await commitAgentAction(
        uid,
        {
          id: `close_${Date.now()}`,
          toolName: 'create_daily_closing',
          title: 'Daily Closing',
          description: '',
          warnings: [],
          idempotencyKey: `close_${todayKey}_${Date.now()}`,
          status: 'pending',
          payload: {
            dateKey: todayKey,
            totalSalesPkr: metrics.totalSalesPkr,
            cashSalesPkr: metrics.cashSalesPkr,
            udhaarSalesPkr: metrics.udhaarSalesPkr,
            repaymentsCollectedPkr: metrics.repaymentsCollectedPkr,
            totalPurchasesPkr: metrics.totalPurchasesPkr,
            estimatedGrossProfitPkr: metrics.estimatedGrossProfitPkr,
            outstandingUdhaarTotalPkr: metrics.outstandingUdhaarTotalPkr,
            lowStockCount: metrics.lowStockCount,
            notes: 'End-of-day closing generated from Reports',
          },
        },
        customers
      );
      setClosingMsg(res.summary);
    } catch (err) {
      setClosingMsg(err instanceof Error ? err.message : 'Failed to create daily closing.');
    } finally {
      setClosingBusy(false);
    }
  };

  const handleShareWhatsAppReport = () => {
    const msg =
      `📊 *DukaanDost AI Business Summary (${todayKey})*\n` +
      `💰 Total Sales: ${formatPkr(metrics.totalSalesPkr)}\n` +
      `💵 Cash / Digital Collected: ${formatPkr(metrics.cashSalesPkr)}\n` +
      `📝 Credit (Udhaar) Sales: ${formatPkr(metrics.udhaarSalesPkr)}\n` +
      `📥 Repayments Collected: ${formatPkr(metrics.repaymentsCollectedPkr)}\n` +
      `🛒 Confirmed Purchases: ${formatPkr(metrics.totalPurchasesPkr)}\n` +
      `📈 Est. Gross Profit: ${formatPkr(metrics.estimatedGrossProfitPkr)}\n` +
      `📒 Total Outstanding Udhaar: ${formatPkr(metrics.outstandingUdhaarTotalPkr)}\n` +
      `⚠️ Low Stock Alerts: ${metrics.lowStockCount}\n` +
      `⚡ Generated via DukaanDost AI`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const maxChartVal = Math.max(
    1000,
    ...metrics.chartDays.map((d) => Math.max(d.sales, d.profit))
  );

  return (
    <div dir={dir} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-[#f5f5f6]">
            Reports, Daily Closing &amp; Business Charts
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9aa0ab]">
            Visual revenue trends, financial reconciliation, fast-moving items, and immutable agent audit logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareWhatsAppReport}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/15 px-4 py-2.5 text-sm font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-600/20 transition-colors cursor-pointer"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            Share Summary WhatsApp
          </button>
          <button
            type="button"
            disabled={closingBusy}
            onClick={handleRunDailyClosing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
          >
            <CheckCircle2 className="h-4 w-4" />
            {closingBusy ? 'Generating Closing...' : 'Run Daily Closing Now'}
          </button>
        </div>
      </div>

      {closingMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200">
          {closingMsg}
        </div>
      )}

      {/* Visual Business Charts Section */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 space-y-6 shadow-xs transition-colors">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-700" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#f5f5f6]">
              7-Day Revenue &amp; Estimated Profit Trend (PKR)
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">Live Analytics</span>
        </div>

        {/* SVG Bar Chart */}
        <div className="h-64 w-full pt-4">
          <div className="flex h-48 items-end justify-between gap-2 sm:gap-6 border-b border-slate-200 dark:border-white/10 pb-2">
            {metrics.chartDays.map((d) => {
              const salesHeightPct = Math.min(100, Math.max(6, (d.sales / maxChartVal) * 100));
              const profitHeightPct = Math.min(100, Math.max(4, (d.profit / maxChartVal) * 100));
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end group relative">
                  {/* Tooltip */}
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] rounded-lg px-2 py-1 whitespace-nowrap z-20 pointer-events-none shadow-md">
                    {d.date}: Sales {formatPkr(d.sales)} | Profit {formatPkr(d.profit)}
                  </div>
                  <div className="flex items-end justify-center w-full gap-1 h-full">
                    <div
                      style={{ height: `${salesHeightPct}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-emerald-700 dark:bg-emerald-600 transition-all duration-300 group-hover:opacity-90"
                    />
                    <div
                      style={{ height: `${profitHeightPct}%` }}
                      className="w-3 sm:w-5 rounded-t-md bg-amber-600 dark:bg-amber-500 transition-all duration-300 group-hover:opacity-90"
                    />
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-[#9aa0ab] mt-1 shrink-0">
                    {d.date}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-6 pt-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#f5f5f6]">
              <span className="h-3 w-3 rounded-sm bg-emerald-700" /> Total Sales (PKR)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#f5f5f6]">
              <span className="h-3 w-3 rounded-sm bg-amber-600" /> Est. Gross Profit (PKR)
            </span>
          </div>
        </div>
      </div>

      {/* Business Intelligence Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 lg:col-span-6 space-y-4 shadow-xs transition-colors">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
            <BarChart3 className="h-4 w-4 text-emerald-800" />
            <span>Today&apos;s Financial Reconciliation ({todayKey})</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/8 text-sm tabular-nums">
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab]">Total Recorded Sales</span>
              <span className="font-semibold text-slate-900 dark:text-[#f5f5f6]" dir="ltr">{formatPkr(metrics.totalSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab]">Cash / EasyPaisa Collected</span>
              <span className="font-medium text-slate-900 dark:text-[#f5f5f6]" dir="ltr">{formatPkr(metrics.cashSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab]">Credit (Udhaar) Sales Today</span>
              <span className="font-medium text-amber-700 dark:text-amber-400" dir="ltr">{formatPkr(metrics.udhaarSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab]">Udhaar Repayments Collected</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400" dir="ltr">
                {formatPkr(metrics.repaymentsCollectedPkr)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab]">Confirmed Purchases Today</span>
              <span className="font-medium text-slate-900 dark:text-[#f5f5f6]" dir="ltr">{formatPkr(metrics.totalPurchasesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 dark:text-[#9aa0ab] font-medium">Estimated Gross Profit</span>
              <span className="font-bold text-emerald-800 dark:text-emerald-400" dir="ltr">
                {formatPkr(metrics.estimatedGrossProfitPkr)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 lg:col-span-6 space-y-4 shadow-xs transition-colors">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">Fast-Moving Products (All Recorded Sales)</h2>
          {metrics.topItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Record sales to view top-performing products and velocity insights.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/8 text-sm tabular-nums">
              {metrics.topItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-900 dark:text-[#f5f5f6]">
                    0{idx + 1}. {item.name}
                  </span>
                  <span className="text-slate-600 dark:text-[#9aa0ab]">
                    {item.qty} sold · <strong className="text-slate-900 dark:text-[#f5f5f6]" dir="ltr">{formatPkr(item.rev)}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Daily Closings */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] overflow-hidden shadow-xs transition-colors">
        <div className="border-b border-slate-200 dark:border-white/10 px-6 py-4 bg-slate-50/70 dark:bg-[#15171b]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
            Daily Closing Snapshots ({dailyClosings.length})
          </h2>
        </div>
        {dailyClosings.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No daily closings generated yet. Click &ldquo;Run Daily Closing Now&rdquo; or ask the
            AI Assistant to close today&apos;s shop.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {dailyClosings.map((c) => (
              <div key={c.id} className="p-6 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                    Date: {c.dateKey}
                  </span>
                  <span className="text-xs text-slate-500">{formatPktTime(c.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-800 dark:text-[#e5e5e7] leading-relaxed">{c.summaryText}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] overflow-hidden shadow-xs transition-colors">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 px-6 py-4 bg-slate-50/70 dark:bg-[#15171b]">
          <ClipboardList className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
            Immutable Agent &amp; Transaction Audit Log ({auditLogs.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-white/8 max-h-80 overflow-y-auto">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs"
            >
              <div className="min-w-0">
                <span className="font-mono font-medium text-slate-800 dark:text-[#f5f5f6]">{log.toolName}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="text-slate-700 dark:text-[#9aa0ab]">{log.summary}</span>
              </div>
              <span className="text-slate-400 shrink-0 tabular-nums">
                {formatPktTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
