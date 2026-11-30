import React from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Package,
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

  return (
    <div dir={dir} className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {profile?.shopName || 'Your Kiryana Store'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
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
          className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.dashboard.todaySales}</span>
            <TrendingUp className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums" dir="ltr">
            {formatPkr(todaySalesTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {todaySales.length} {t.dashboard.receiptsToday}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.dashboard.estProfit}</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-800 tabular-nums" dir="ltr">
            {formatPkr(todayProfitTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t.dashboard.profitNote}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.dashboard.outstandingUdhaar}</span>
            <Users className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums" dir="ltr">
            {formatPkr(totalUdhaar)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {customers.filter((c) => c.outstandingBalancePkr > 0).length} {t.dashboard.activeCustomers}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
          whileHover={{ y: -2 }}
          className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-700/35"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.dashboard.lowStockAlerts}</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                lowStockProducts.length > 0 ? 'text-amber-600' : 'text-emerald-700'
              }`}
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {lowStockProducts.length} {t.dashboard.itemsUnit}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {draftPoCount} {t.dashboard.draftPosPending}
          </p>
        </motion.div>
      </div>

      {/* Main Split: Low Stock Replenishment + Recent Sales */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              {t.dashboard.lowStockTitle}
            </h2>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('inventory'))}
              className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
            >
              {t.dashboard.viewInventory}
            </button>
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {t.dashboard.allStockHealthy}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.urduName ? `${item.urduName} · ` : ''}
                      Reorder at {item.reorderLevel} {item.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums" dir="ltr">
                    <p className="text-sm font-semibold text-amber-700">
                      {item.stockQty} {item.unit} left
                    </p>
                    <p className="text-xs text-slate-500">
                      Cost {formatPkr(item.costPricePkr)}/{item.unit}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">{t.dashboard.recentSalesTitle}</h2>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('sales'))}
              className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
            >
              {t.dashboard.allSales}
            </button>
          </div>
          {sales.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <Package className="mx-auto h-7 w-7 text-slate-300" />
              <p className="text-sm text-slate-500">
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
            <div className="divide-y divide-slate-100">
              {sales.slice(0, 6).map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {sale.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500">
                      {sale.receiptNo} · {sale.customerName} · {sale.paymentMethod} ·{' '}
                      {formatPktTime(sale.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatPkr(sale.totalAmountPkr)}
                    </p>
                    <p className="text-xs text-emerald-700">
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
