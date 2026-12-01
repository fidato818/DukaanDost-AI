import React from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Package,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { TRANSLATIONS } from '../i18n/translations';
import {
  formatPkr,
  formatPktTime,
  getPakistanDateKey,
} from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setActiveTab } from '../store/shopSlice';
import { SystemFlowGraph } from './SystemFlowGraph';

export const DashboardView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { lang, dir } = useLanguage();
  const t = TRANSLATIONS[lang];
  const profile = useAppSelector((s) => s.auth.profile);
  const products = useAppSelector((s) => s.inventory.products);
  const { customers, sales, purchases } = useAppSelector((s) => s.transactions);

  const todayKey = getPakistanDateKey();
  const todaySales = sales.filter((s) => {
    if (!s.createdAt) return false;
    return getPakistanDateKey(new Date(s.createdAt)) === todayKey;
  });

  const todaySalesTotal = todaySales.reduce((sum, s) => sum + s.totalAmountPkr, 0);
  const todayProfitTotal = todaySales.reduce((sum, s) => sum + s.estimatedProfitPkr, 0);
  const totalUdhaar = customers.reduce((sum, c) => sum + c.outstandingBalancePkr, 0);
  const lowStockProducts = products.filter((p) => p.stockQty <= p.reorderLevel);
  const draftPoCount = purchases.filter((p) => p.status === 'draft_po').length;

  const overdueDays = profile?.overdueDaysThreshold ?? 14;
  const overdueCustomers = customers.filter((c) => {
    if (c.outstandingBalancePkr <= 0 || !c.lastTransactionAt) return false;
    return (Date.now() - new Date(c.lastTransactionAt).getTime()) / (1000 * 60 * 60 * 24) >= overdueDays;
  });

  return (
    <div dir={dir} className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-[#f5f5f6]">
            {profile?.shopName || 'Your Kiryana Store'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9aa0ab]">
            {profile?.city || 'Pakistan'} · PKT {todayKey} ·{' '}
            {products.length} {t.dashboard.itemsUnit}
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setActiveTab('assistant'))}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Bot className="h-4 w-4" />
          {t.dashboard.openAssistant}
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">
            <span>{t.dashboard.todaySales}</span>
            <TrendingUp className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#f5f5f6] tabular-nums" dir="ltr">
            {formatPkr(todaySalesTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab] tabular-nums">
            {todaySales.length} {t.dashboard.receiptsToday}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">
            <span>{t.dashboard.estProfit}</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-800 dark:text-emerald-400 tabular-nums" dir="ltr">
            {formatPkr(todayProfitTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab]">
            {t.dashboard.profitNote}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">
            <span>{t.dashboard.outstandingUdhaar}</span>
            <Users className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#f5f5f6] tabular-nums" dir="ltr">
            {formatPkr(totalUdhaar)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab] tabular-nums">
            {customers.filter((c) => c.outstandingBalancePkr > 0).length} {t.dashboard.activeCustomers}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">
            <span>{t.dashboard.lowStockAlerts}</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                lowStockProducts.length > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#f5f5f6] tabular-nums">
            {lowStockProducts.length} {t.dashboard.itemsUnit}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab] tabular-nums">
            {draftPoCount} {t.dashboard.draftPosPending}
          </p>
        </motion.div>
      </div>

      {/* Smart AI Insights & Recommendations Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => dispatch(setActiveTab('inventory'))}
          className="text-left rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 hover:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>30-Day Velocity Forecast</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {lowStockProducts.length > 0
              ? `${lowStockProducts.length} SKU(s) including ${lowStockProducts[0].name} need replenishment soon. Open Inventory to draft POs.`
              : 'All tracked SKUs currently have safe runway based on 30-day counter demand.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => dispatch(setActiveTab('purchases'))}
          className="text-left rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/50 dark:bg-amber-950/20 p-4 hover:border-amber-500/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <Bot className="h-3.5 w-3.5" />
            <span>Automated PO Recommendations</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {draftPoCount > 0
              ? `${draftPoCount} AI-drafted wholesale purchase order(s) waiting for your 1-tap approval.`
              : 'No pending supplier POs. Snap an invoice or run Stock Projection anytime.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => dispatch(setActiveTab('customers'))}
          className="text-left rounded-xl border border-sky-200/80 dark:border-sky-500/25 bg-sky-50/50 dark:bg-sky-950/20 p-4 hover:border-sky-500/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-800 dark:text-sky-300">
            <Users className="h-3.5 w-3.5" />
            <span>Udhaar Recovery Intelligence</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {overdueCustomers.length > 0
              ? `${overdueCustomers.length} customer balance(s) passed your ${overdueDays}-day threshold. Review Khata reminders.`
              : `All active udhaar accounts (${formatPkr(totalUdhaar)}) are within ${overdueDays}-day terms.`}
          </p>
        </button>
      </div>

      {/* Interactive SVG + CSS System Flow Visualization */}
      <SystemFlowGraph
        productCount={products.length}
        lowStockCount={lowStockProducts.length}
        todaySalesCount={todaySales.length}
        todaySalesPkr={todaySalesTotal}
        totalUdhaarPkr={totalUdhaar}
        draftPoCount={draftPoCount}
        onOpenAssistant={() => dispatch(setActiveTab('assistant'))}
        variant="dashboard"
      />

      {/* Main Split: Low Stock Replenishment + Recent Sales */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
              {t.dashboard.lowStockTitle}
            </h2>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('inventory'))}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {t.dashboard.viewInventory}
            </button>
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-[#9aa0ab]">
              {t.dashboard.allStockHealthy}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/8">
              {lowStockProducts.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-[#f5f5f6] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9aa0ab]">
                      {item.urduName ? `${item.urduName} · ` : ''}
                      Reorder at {item.reorderLevel} {item.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums" dir="ltr">
                    <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                      {item.stockQty} {item.unit} left
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9aa0ab]">
                      Cost {formatPkr(item.costPricePkr)}/{item.unit}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
              {t.dashboard.recentSalesTitle}
            </h2>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('sales'))}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {t.dashboard.allSales}
            </button>
          </div>
          {sales.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <Package className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500 dark:text-[#9aa0ab]">
                No sales recorded yet. Speak a sale in the AI Assistant or use Manual POS.
              </p>
              <button
                type="button"
                onClick={() => dispatch(setActiveTab('assistant'))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-900 cursor-pointer"
              >
                Record First Sale via AI
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/8">
              {sales.slice(0, 6).map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-[#f5f5f6] truncate">
                      {sale.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#9aa0ab]">
                      {sale.receiptNo} · {sale.customerName} · {sale.paymentMethod} ·{' '}
                      {formatPktTime(sale.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
                      {formatPkr(sale.totalAmountPkr)}
                    </p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      +{formatPkr(sale.estimatedProfitPkr)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
