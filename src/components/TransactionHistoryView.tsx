import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  History,
  MessageCircle,
  Printer,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import {
  formatPkr,
  formatPktTime,
} from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { Sale } from '../types/domain';

export type TxFilterType = 'all' | 'sale' | 'purchase' | 'udhaar' | 'repayment';

export const TransactionHistoryView: React.FC = () => {
  const { dir } = useLanguage();
  const { sales, purchases, udhaarLedger } = useAppSelector((s) => s.transactions);

  const [filterType, setFilterType] = useState<TxFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Normalize all transactions into a unified list
  const unifiedTransactions = useMemo(() => {
    const list: Array<{
      id: string;
      type: 'sale' | 'purchase' | 'udhaar_credit' | 'repayment';
      title: string;
      subtitle: string;
      amountPkr: number;
      profitPkr?: number;
      timestampIso?: string;
      metaBadge: string;
      saleData?: Sale;
    }> = [];

    for (const s of sales) {
      const itemsStr = s.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ');
      list.push({
        id: s.id,
        type: 'sale',
        title: `Sale · ${s.receiptNo}`,
        subtitle: `${s.customerName} (${s.paymentMethod.replace('_', '/')}) — ${itemsStr}`,
        amountPkr: s.totalAmountPkr,
        profitPkr: s.estimatedProfitPkr,
        timestampIso: s.createdAt,
        metaBadge: 'Sale Receipt',
        saleData: s,
      });
    }

    for (const p of purchases) {
      const itemsStr = p.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ');
      list.push({
        id: p.id,
        type: 'purchase',
        title: `Purchase PO · ${p.invoiceNumber || p.id.slice(0, 8)}`,
        subtitle: `${p.supplierName} — ${itemsStr}`,
        amountPkr: p.totalAmountPkr,
        timestampIso: p.createdAt,
        metaBadge: p.status === 'confirmed' ? 'Stock Received' : 'Draft PO',
      });
    }

    for (const u of udhaarLedger) {
      if (u.type === 'credit_given') {
        list.push({
          id: u.id,
          type: 'udhaar_credit',
          title: `Udhaar Credit · ${u.customerName}`,
          subtitle: u.note || `Credit extended to ${u.customerName}`,
          amountPkr: u.amountPkr,
          timestampIso: u.createdAt,
          metaBadge: 'Credit Balance',
        });
      } else if (u.type === 'repayment_received') {
        list.push({
          id: u.id,
          type: 'repayment',
          title: `Udhaar Repayment (Wapsi) · ${u.customerName}`,
          subtitle: u.note || `Repayment received from ${u.customerName}`,
          amountPkr: u.amountPkr,
          timestampIso: u.createdAt,
          metaBadge: 'Cash Received',
        });
      }
    }

    // Sort by timestamp descending
    return list.sort((a, b) => {
      const tA = a.timestampIso ? new Date(a.timestampIso).getTime() : 0;
      const tB = b.timestampIso ? new Date(b.timestampIso).getTime() : 0;
      return tB - tA;
    });
  }, [sales, purchases, udhaarLedger]);

  const filteredTransactions = useMemo(() => {
    return unifiedTransactions.filter((tx) => {
      if (filterType === 'sale' && tx.type !== 'sale') return false;
      if (filterType === 'purchase' && tx.type !== 'purchase') return false;
      if (filterType === 'udhaar' && tx.type !== 'udhaar_credit') return false;
      if (filterType === 'repayment' && tx.type !== 'repayment') return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.subtitle.toLowerCase().includes(q) ||
        tx.metaBadge.toLowerCase().includes(q)
      );
    });
  }, [unifiedTransactions, filterType, searchQuery]);

  // Aggregate stats
  const totalSalesVolume = sales.reduce((sum, s) => sum + s.totalAmountPkr, 0);
  const totalPurchasesVolume = purchases.reduce((sum, p) => sum + p.totalAmountPkr, 0);
  const totalRepaymentsVolume = udhaarLedger
    .filter((u) => u.type === 'repayment_received')
    .reduce((sum, u) => sum + u.amountPkr, 0);

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsAppSale = (s?: Sale) => {
    if (!s) return;
    const itemsText = s.items
      .map((i) => `• ${i.quantity} ${i.unit} ${i.productName} - ${formatPkr(i.lineTotalPkr)}`)
      .join('\n');
    const msg =
      `🧾 *DukaanDost AI Receipt #${s.receiptNo}*\n` +
      `👤 Customer: ${s.customerName}\n` +
      `💳 Payment: ${s.paymentMethod.replace('_', ' ').toUpperCase()}\n` +
      `-------------------\n` +
      `${itemsText}\n` +
      `-------------------\n` +
      `*Total Amount: ${formatPkr(s.totalAmountPkr)}*\n` +
      `Thank you for shopping with us! 🙏`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Type', 'Title', 'Details', 'Amount (PKR)', 'Timestamp (PKT)'];
    const rows = unifiedTransactions.map((tx) => [
      tx.id,
      tx.type,
      `"${tx.title.replace(/"/g, '""')}"`,
      `"${tx.subtitle.replace(/"/g, '""')}"`,
      tx.amountPkr,
      tx.timestampIso || '',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `dukaandost_transaction_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div dir={dir} className="space-y-6">
      {/* Header & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-[#f5f5f6]">
            Complete Transaction History
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9aa0ab]">
            Unified immutable audit ledger recording all counter sales, wholesale purchase POs, udhaar credits, and repayments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#191b1f] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-[#f5f5f6] hover:bg-slate-50 dark:hover:bg-[#24272d] cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#191b1f] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-[#f5f5f6] hover:bg-slate-50 dark:hover:bg-[#24272d] cursor-pointer transition-colors"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            Print Ledger
          </button>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">Total Sales Volume</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#f5f5f6] tabular-nums" dir="ltr">
            {formatPkr(totalSalesVolume)}
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {sales.length} counter receipt(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">Total Purchases Volume</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-[#f5f5f6] tabular-nums" dir="ltr">
            {formatPkr(totalPurchasesVolume)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab] tabular-nums">
            {purchases.length} supplier order(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">Udhaar Repayments Collected</p>
          <p className="mt-2 text-2xl font-bold text-emerald-800 dark:text-emerald-400 tabular-nums" dir="ltr">
            {formatPkr(totalRepaymentsVolume)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0ab] tabular-nums">
            {udhaarLedger.filter((u) => u.type === 'repayment_received').length} cash wapsi transaction(s)
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Transactions' },
              { id: 'sale', label: 'Sales' },
              { id: 'purchase', label: 'Purchases' },
              { id: 'udhaar', label: 'Udhaar Credit' },
              { id: 'repayment', label: 'Repayments' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                filterType === tab.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-[#121316] text-slate-600 dark:text-[#9aa0ab] hover:bg-slate-200 dark:hover:bg-[#24272d]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search receipt, item, customer..."
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] pl-9 pr-3 text-xs text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none"
          />
        </div>
      </div>

      {/* Transaction Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] overflow-hidden shadow-xs">
        <div className="border-b border-slate-200 dark:border-white/10 px-5 py-3.5 bg-slate-50/70 dark:bg-[#15171b]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
            Ledger Entries ({filteredTransactions.length})
          </h2>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500 dark:text-[#9aa0ab]">No transactions found matching your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#15171b] text-xs font-medium text-slate-500 dark:text-[#9aa0ab]">
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Status / Badge</th>
                  <th className="px-5 py-3 text-right">Amount (PKR)</th>
                  <th className="px-5 py-3 text-right">Timestamp (PKT)</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/8 tabular-nums">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-[#1d1f24] transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          tx.type === 'sale'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : tx.type === 'purchase'
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300'
                            : tx.type === 'repayment'
                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                        }`}
                      >
                        {tx.type === 'sale' ? (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        ) : tx.type === 'purchase' ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                        {tx.type.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-[#f5f5f6] text-xs">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#9aa0ab] mt-0.5 truncate max-w-lg">
                        {tx.subtitle}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-[#9aa0ab]">
                      <span className="rounded-md bg-slate-100 dark:bg-[#121316] px-2 py-1 font-mono text-[11px]">
                        {tx.metaBadge}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-semibold whitespace-nowrap ${
                        tx.type === 'sale' || tx.type === 'repayment'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-[#f5f5f6]'
                      }`}
                      dir="ltr"
                    >
                      {tx.type === 'sale' || tx.type === 'repayment' ? '+' : ''}
                      {formatPkr(tx.amountPkr)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500 dark:text-[#9aa0ab] whitespace-nowrap">
                      {formatPktTime(tx.timestampIso)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {tx.type === 'sale' && tx.saleData ? (
                        <button
                          type="button"
                          onClick={() => handleShareWhatsAppSale(tx.saleData)}
                          title="Share Receipt via WhatsApp"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/10 dark:bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-600/20 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                          Share WhatsApp
                        </button>
                      ) : (
                        <span className="text-slate-300 dark:text-white/20 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
