import React, { useMemo, useState } from 'react';
import { Plus, Receipt, Search, ShoppingBag } from 'lucide-react';
import {
  commitManualSale,
  formatPkr,
  formatPktTime,
} from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setActiveTab } from '../store/shopSlice';
import type { Sale } from '../types/domain';

export const SalesView: React.FC = () => {
  const dispatch = useAppDispatch();
  const uid = useAppSelector((s) => s.auth.uid);
  const products = useAppSelector((s) => s.inventory.products);
  const { customers, sales } = useAppSelector((s) => s.transactions);

  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qty, setQty] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod']>('cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [paidUpfront, setPaidUpfront] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const lineTotal = selectedProduct
    ? Math.round(selectedProduct.sellingPricePkr * Math.max(0, Number(qty) || 0))
    : 0;

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) =>
        s.receiptNo.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  }, [sales, search]);

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !selectedProduct) return;
    const quantity = Number(qty);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFeedback({ type: 'err', msg: 'Please enter a valid positive quantity.' });
      return;
    }
    if ((paymentMethod === 'udhaar' || paymentMethod === 'split') && !selectedCustomerId) {
      setFeedback({ type: 'err', msg: 'Please select a customer for udhaar or split sales.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const cust = customers.find((c) => c.id === selectedCustomerId);
      const res = await commitManualSale(
        uid,
        {
          items: [{ product: selectedProduct, quantity }],
          paymentMethod,
          customer: cust,
          paidAmountPkr: paymentMethod === 'split' ? Number(paidUpfront || 0) : undefined,
        },
        customers
      );
      setFeedback({ type: 'ok', msg: res.summary });
      setQty('1');
      setPaidUpfront('');
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Failed to save sale.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Sales Ledger &amp; Quick POS</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Every sale automatically deducts inventory stock and updates udhaar if on credit.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setActiveTab('assistant'))}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Speak a Sale in AI Assistant
        </button>
      </div>

      {/* Quick Manual Sale Form */}
      <form
        onSubmit={handleRecordSale}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Quick Manual Sale</h2>
          {selectedProduct && (
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              Estimated Total: <strong className="text-slate-900">{formatPkr(lineTotal)}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Product</label>
            <select
              value={selectedProduct?.id || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatPkr(p.sellingPricePkr)}/{p.unit} ({p.stockQty} avail)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Qty ({selectedProduct?.unit || 'unit'})
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Payment</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as Sale['paymentMethod'])}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              <option value="cash">Cash</option>
              <option value="easypaisa_jazzcash">EasyPaisa / JazzCash</option>
              <option value="udhaar">Udhaar (Credit)</option>
              <option value="split">Split (Cash + Udhaar)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting || !selectedProduct}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Record Sale'}
            </button>
          </div>
        </div>

        {(paymentMethod === 'udhaar' || paymentMethod === 'split') && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Customer (Required for Udhaar)
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                <option value="">Select Customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Current Udhaar: {formatPkr(c.outstandingBalancePkr)})
                  </option>
                ))}
              </select>
            </div>
            {paymentMethod === 'split' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Cash Paid Upfront (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  max={lineTotal}
                  value={paidUpfront}
                  onChange={(e) => setPaidUpfront(e.target.value)}
                  placeholder="e.g. 500"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </form>

      {/* Sales History Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Completed Receipts ({filteredSales.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt, item, customer..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filteredSales.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ShoppingBag className="mx-auto h-7 w-7 text-slate-300" />
            <p className="text-sm text-slate-500">No matching sales found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Receipt</th>
                  <th className="px-5 py-3">Items Sold</th>
                  <th className="px-5 py-3">Customer / Method</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Est. Profit</th>
                  <th className="px-5 py-3 text-right">Time (PKT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-800 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Receipt className="h-3.5 w-3.5 text-slate-400" />
                        {s.receiptNo}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-900">
                      {s.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {s.customerName} · {s.paymentMethod.replace('_', '/')}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatPkr(s.totalAmountPkr)}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-emerald-700 whitespace-nowrap">
                      +{formatPkr(s.estimatedProfitPkr)}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                      {formatPktTime(s.createdAt)}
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
