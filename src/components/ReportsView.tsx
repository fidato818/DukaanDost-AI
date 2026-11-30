import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, ClipboardList } from 'lucide-react';
import {
  commitAgentAction,
  formatPkr,
  formatPktTime,
  getPakistanDateKey,
} from '../services/firestoreService';
import { useAppSelector } from '../store';

export const ReportsView: React.FC = () => {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Reports, Daily Closing &amp; Audit Trail
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Live business intelligence, fast-moving items, and immutable agent audit logs.
          </p>
        </div>
        <button
          type="button"
          disabled={closingBusy}
          onClick={handleRunDailyClosing}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          {closingBusy ? 'Generating Closing...' : 'Run Daily Closing Now'}
        </button>
      </div>

      {closingMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {closingMsg}
        </div>
      )}

      {/* Business Intelligence Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-emerald-800" />
            <span>Today&apos;s Financial Reconciliation ({todayKey})</span>
          </div>
          <div className="divide-y divide-slate-100 text-sm tabular-nums">
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600">Total Recorded Sales</span>
              <span className="font-semibold text-slate-900">{formatPkr(metrics.totalSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600">Cash / EasyPaisa Collected</span>
              <span className="font-medium text-slate-900">{formatPkr(metrics.cashSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600">Credit (Udhaar) Sales Today</span>
              <span className="font-medium text-amber-700">{formatPkr(metrics.udhaarSalesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600">Udhaar Repayments Collected</span>
              <span className="font-medium text-emerald-700">
                {formatPkr(metrics.repaymentsCollectedPkr)}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600">Confirmed Purchases Today</span>
              <span className="font-medium text-slate-900">{formatPkr(metrics.totalPurchasesPkr)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-600 font-medium">Estimated Gross Profit</span>
              <span className="font-bold text-emerald-800">
                {formatPkr(metrics.estimatedGrossProfitPkr)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Fast-Moving Products (All Recorded Sales)</h2>
          {metrics.topItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Record sales to view top-performing products and velocity insights.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm tabular-nums">
              {metrics.topItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-900">
                    0{idx + 1}. {item.name}
                  </span>
                  <span className="text-slate-600">
                    {item.qty} sold · <strong className="text-slate-900">{formatPkr(item.rev)}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Daily Closings */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Daily Closing Snapshots ({dailyClosings.length})
          </h2>
        </div>
        {dailyClosings.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No daily closings generated yet. Click &ldquo;Run Daily Closing Now&rdquo; or ask the
            AI Assistant to close today&apos;s shop.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {dailyClosings.map((c) => (
              <div key={c.id} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-emerald-800">
                    Date: {c.dateKey}
                  </span>
                  <span className="text-xs text-slate-500">{formatPktTime(c.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{c.summaryText}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit Logs */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
          <ClipboardList className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Immutable Agent &amp; Transaction Audit Log ({auditLogs.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
            >
              <div className="min-w-0">
                <span className="font-mono font-medium text-slate-800">{log.toolName}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="text-slate-700">{log.summary}</span>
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
