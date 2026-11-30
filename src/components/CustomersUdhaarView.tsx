import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Users } from 'lucide-react';
import {
  addCustomerManual,
  commitAgentAction,
  formatPkr,
  formatPktTime,
} from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { Customer } from '../types/domain';

export const CustomersUdhaarView: React.FC = () => {
  const { uid, profile } = useAppSelector((s) => s.auth);
  const { customers, udhaarLedger } = useAppSelector((s) => s.transactions);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [showAddCust, setShowAddCust] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const overdueDays = profile?.overdueDaysThreshold || 14;
  const totalOutstanding = customers.reduce((s, c) => s + c.outstandingBalancePkr, 0);

  const selectedCustomer: Customer | undefined = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || customers[0],
    [customers, selectedCustomerId]
  );

  const customerHistory = useMemo(() => {
    if (!selectedCustomer) return [];
    return udhaarLedger.filter((u) => u.customerId === selectedCustomer.id);
  }, [udhaarLedger, selectedCustomer]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !custName.trim()) return;
    setBusy(true);
    try {
      const id = await addCustomerManual(uid, {
        name: custName,
        phone: custPhone,
        notes: custNotes,
      });
      setSelectedCustomerId(id);
      setShowAddCust(false);
      setCustName('');
      setCustPhone('');
      setCustNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handleUdhaarMutation = async (type: 'record_credit_repayment' | 'record_customer_credit') => {
    if (!uid || !selectedCustomer) return;
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback('Enter a valid amount greater than Rs 0.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await commitAgentAction(
        uid,
        {
          id: `manual_udh_${Date.now()}`,
          toolName: type,
          title: type,
          description: '',
          warnings: [],
          idempotencyKey: `${type}_${selectedCustomer.id}_${Date.now()}`,
          status: 'pending',
          payload: {
            customerId: selectedCustomer.id,
            customerName: selectedCustomer.name,
            amountPkr: amt,
            dueDate: '',
            note: noteInput.trim() || (type === 'record_credit_repayment' ? 'Cash repayment' : 'Manual udhaar entry'),
          },
        },
        customers
      );
      setFeedback(res.summary);
      setAmountInput('');
      setNoteInput('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update udhaar ledger.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Customers &amp; Udhaar Khata</h1>
          <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
            Total Outstanding Udhaar: <strong className="text-slate-900">{formatPkr(totalOutstanding)}</strong> · Overdue alert after {overdueDays} days
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddCust(!showAddCust)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      {showAddCust && (
        <form
          onSubmit={handleAddCustomer}
          className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              required
              type="text"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="e.g. Usman Tariq"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
            <input
              type="text"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="0300-1234567"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Notes / Address</label>
            <input
              type="text"
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              placeholder="Gali #4"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-lg bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 cursor-pointer"
          >
            Save Customer
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Customer Directory */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5 overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Customers ({customers.length})
            </h2>
          </div>
          {customers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <Users className="mx-auto mb-2 h-7 w-7 text-slate-300" />
              No customers added yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {customers.map((c) => {
                const daysSince = c.lastTransactionAt
                  ? Math.floor((Date.now() - new Date(c.lastTransactionAt).getTime()) / 86400000)
                  : 0;
                const isOverdue = c.outstandingBalancePkr > 0 && daysSince >= overdueDays;
                const active = selectedCustomer?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(c.id)}
                    className={`w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors cursor-pointer ${
                      active ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {c.phone || 'No phone'}
                        {isOverdue ? ` · Overdue (${daysSince}d)` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p
                        className={`text-sm font-bold ${
                          c.outstandingBalancePkr > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatPkr(c.outstandingBalancePkr)}
                      </p>
                      <p className="text-xs text-slate-400">
                        {c.outstandingBalancePkr > 0 ? 'Udhaar due' : 'Clear'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Customer Ledger & Quick Repayment */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7 p-5 space-y-5">
          {selectedCustomer ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{selectedCustomer.name}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedCustomer.phone || 'No phone'} · {selectedCustomer.notes || 'Regular customer'}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-xs text-slate-500">Current Balance</p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatPkr(selectedCustomer.outstandingBalancePkr)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="number"
                  min="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Amount in PKR (e.g. 2000)"
                  className="h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
                />
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Note (optional)"
                  className="h-10 rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUdhaarMutation('record_credit_repayment')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Record Repayment (Wapsi)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUdhaarMutation('record_customer_credit')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <ArrowUpRight className="h-4 w-4 text-amber-700" />
                  Add Udhaar Credit
                </button>
              </div>

              {feedback && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                  {feedback}
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Transaction History</h3>
                {customerHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    No udhaar entries logged yet for {selectedCustomer.name}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {customerHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs tabular-nums"
                      >
                        <div>
                          <p className="font-medium text-slate-900">
                            {entry.type === 'repayment_received'
                              ? 'Repayment Received'
                              : 'Udhaar Given'}
                          </p>
                          <p className="text-slate-500">
                            {entry.note || 'Ledger entry'} · {formatPktTime(entry.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-semibold ${
                              entry.type === 'repayment_received'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {entry.type === 'repayment_received' ? '-' : '+'}
                            {formatPkr(entry.amountPkr)}
                          </p>
                          <p className="text-slate-400">
                            Bal: {formatPkr(entry.balanceAfterPkr)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a customer to view their udhaar ledger.</p>
          )}
        </div>
      </div>
    </div>
  );
};
