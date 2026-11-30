import React, { useState } from 'react';
import { Camera, CheckCircle2, FileText, PackageCheck } from 'lucide-react';
import {
  confirmDraftPurchaseOrder,
  formatPkr,
  formatPktTime,
} from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setActiveTab } from '../store/shopSlice';
import type { Purchase } from '../types/domain';

export const PurchasesView: React.FC = () => {
  const dispatch = useAppDispatch();
  const uid = useAppSelector((s) => s.auth.uid);
  const purchases = useAppSelector((s) => s.transactions.purchases);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'draft_po'>('all');
  const [msg, setMsg] = useState<string | null>(null);

  const visiblePurchases = purchases.filter((p) =>
    filter === 'all' ? true : p.status === filter
  );

  const handleConfirmPo = async (po: Purchase) => {
    if (!uid) return;
    setConfirmingId(po.id);
    setMsg(null);
    try {
      await confirmDraftPurchaseOrder(uid, po);
      setMsg(`Confirmed ${po.invoiceNumber || po.supplierName} and added stock to inventory.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to confirm purchase order.');
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Supplier Purchases &amp; Draft POs
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Scan wholesale bills in the AI Assistant or approve replenishment Purchase Orders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setActiveTab('assistant'))}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Camera className="h-4 w-4" />
          Scan Supplier Invoice
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(['all', 'confirmed', 'draft_po'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === tab
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'all' ? 'All Records' : tab === 'confirmed' ? 'Confirmed Bills' : 'Draft POs'}
          </button>
        ))}
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {msg}
        </div>
      )}

      {visiblePurchases.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <FileText className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-600">
            No supplier purchases recorded yet. Upload a supplier bill photo in AI Assistant to
            automatically extract items and update stock.
          </p>
          <button
            type="button"
            onClick={() => dispatch(setActiveTab('assistant'))}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-900 cursor-pointer"
          >
            Open Invoice Scanner
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePurchases.map((po) => (
            <div
              key={po.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {po.status === 'confirmed' ? 'Confirmed Purchase' : 'Draft Purchase Order'} ·{' '}
                    {po.source.replace('_', ' ')} · {formatPktTime(po.createdAt)}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                    {po.supplierName}{' '}
                    {po.invoiceNumber ? (
                      <span className="font-mono text-xs text-slate-500">
                        (#{po.invoiceNumber})
                      </span>
                    ) : null}
                  </h3>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-base font-bold text-slate-900">
                    {formatPkr(po.totalAmountPkr)}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Payment: {po.paymentStatus}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-100 bg-slate-50 p-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200">
                      <th className="pb-1.5 font-medium">Item</th>
                      <th className="pb-1.5 font-medium text-right">Qty</th>
                      <th className="pb-1.5 font-medium text-right">Unit Cost</th>
                      <th className="pb-1.5 font-medium text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {po.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 font-medium text-slate-800">{item.productName}</td>
                        <td className="py-1.5 text-right text-slate-700">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-1.5 text-right text-slate-700">
                          {formatPkr(item.unitCostPkr)}
                        </td>
                        <td className="py-1.5 text-right font-semibold text-slate-900">
                          {formatPkr(item.lineTotalPkr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {po.status === 'draft_po' ? (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-amber-800 font-medium">
                    Awaiting stock receipt confirmation
                  </span>
                  <button
                    type="button"
                    disabled={confirmingId === po.id}
                    onClick={() => handleConfirmPo(po)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
                  >
                    <PackageCheck className="h-4 w-4" />
                    {confirmingId === po.id ? 'Updating Stock...' : 'Confirm & Receive Stock'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Stock updated in inventory
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
