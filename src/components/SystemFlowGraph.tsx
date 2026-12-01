import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Cpu,
  Database,
  Mic,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { formatPkr } from '../services/firestoreService';

export interface SystemFlowProps {
  productCount?: number;
  lowStockCount?: number;
  todaySalesCount?: number;
  todaySalesPkr?: number;
  totalUdhaarPkr?: number;
  draftPoCount?: number;
  onOpenAssistant?: () => void;
  variant?: 'dashboard' | 'showcase';
}

type FlowScenarioId = 'sale_sync' | 'udhaar_repay' | 'invoice_po' | 'velocity_forecast';

interface FlowScenario {
  id: FlowScenarioId;
  label: string;
  inputCommand: string;
  activeModules: Array<'inventory' | 'sales' | 'ledger'>;
  routerNote: string;
  inventoryTrace: string;
  salesTrace: string;
  ledgerTrace: string;
  commitResult: string;
}

const FLOW_SCENARIOS: FlowScenario[] = [
  {
    id: 'sale_sync',
    label: 'Sale + Stock Sync',
    inputCommand: '"Aj 5 kilo cheeni aur 2 oil bottle cash par sale hui"',
    activeModules: ['sales', 'inventory'],
    routerNote: 'Intent Router splits POS receipt + SKU stock deduction',
    inventoryTrace: 'Deducts 5 kg Sugar + 2 L Oil · Checks reorder threshold',
    salesTrace: 'Computes Rs 1,920 total + Rs 280 gross margin in PKR',
    ledgerTrace: 'Logs Cash Receipt #DD-408 (0 PKR added to Udhaar)',
    commitResult: 'Firestore Atomic Batch + IndexedDB Offline Cache Synced',
  },
  {
    id: 'udhaar_repay',
    label: 'Udhaar Credit & Wapsi',
    inputCommand: '"Ali Raza ne Rs 2,000 udhaar wapas kiye aur 10kg atta le gaya"',
    activeModules: ['sales', 'ledger', 'inventory'],
    routerNote: 'Cross-module orchestration across POS, Khata & Stock',
    inventoryTrace: 'Deducts 1 bag Chakki Atta 10kg from live catalog',
    salesTrace: 'Records split sale Rs 1,420 against customer profile',
    ledgerTrace: 'Credits Rs 2,000 wapsi · Net balance updated to Rs 670',
    commitResult: 'Customer Khata + Audit Log + Receipt Committed Atomically',
  },
  {
    id: 'invoice_po',
    label: 'Invoice OCR + Restock',
    inputCommand: 'Photo Upload: Wholesale Distributor Cash Memo (#INV-882)',
    activeModules: ['inventory', 'ledger'],
    routerNote: 'Multimodal Vision parses handwritten/printed supplier lines',
    inventoryTrace: 'Adds 24 packs Tapal + 30 kg Rice · Updates costPricePkr',
    salesTrace: 'Recalculates retail margin % for counter POS pricing',
    ledgerTrace: 'Records wholesale payable Rs 28,450 under Purchases',
    commitResult: 'Supplier Purchase Record + Catalog Stock Updated',
  },
  {
    id: 'velocity_forecast',
    label: '30-Day Stockout Forecast',
    inputCommand: 'Autonomous Check: Analyze 30-day sales velocity & draft POs',
    activeModules: ['inventory', 'sales'],
    routerNote: 'Predictive velocity model compares trailing 30d run rate',
    inventoryTrace: 'Flags Tapal Danedar (2.1 days left) & drafts restock PO',
    salesTrace: 'Reads 30-day counter demand curve (14 units/week avg)',
    ledgerTrace: 'Estimates supplier budget Rs 11,400 for shopkeeper sign-off',
    commitResult: 'Draft Purchase Order Created + Push Notification Triggered',
  },
];

export const SystemFlowGraph: React.FC<SystemFlowProps> = ({
  productCount = 42,
  lowStockCount = 3,
  todaySalesCount = 18,
  todaySalesPkr = 48450,
  totalUdhaarPkr = 19200,
  draftPoCount = 1,
  onOpenAssistant,
  variant = 'dashboard',
}) => {
  const [selectedId, setSelectedId] = useState<FlowScenarioId>('sale_sync');
  const scenario = FLOW_SCENARIOS.find((s) => s.id === selectedId) || FLOW_SCENARIOS[0];

  const isInventoryActive = scenario.activeModules.includes('inventory');
  const isSalesActive = scenario.activeModules.includes('sales');
  const isLedgerActive = scenario.activeModules.includes('ledger');

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors ${
        variant === 'showcase'
          ? 'border-white/12 bg-[#12141a] text-white shadow-2xl'
          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] text-slate-900 dark:text-[#f5f5f6]'
      }`}
    >
      {/* Header & Interactive Scenario Selector */}
      <div
        className={`flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between px-5 py-4 border-b ${
          variant === 'showcase'
            ? 'border-white/10 bg-[#161922]'
            : 'border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-[#14161a]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight flex items-center gap-2">
              <span>Multi-Agent System Flow</span>
              <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                · Live Architecture
              </span>
            </h2>
            <p
              className={`text-xs truncate ${
                variant === 'showcase' ? 'text-slate-400' : 'text-slate-500 dark:text-[#9aa0ab]'
              }`}
            >
              Interactive SVG dataflow across Inventory, Sales POS, and Udhaar Ledger AI modules
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FLOW_SCENARIOS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : variant === 'showcase'
                    ? 'bg-white/6 text-slate-300 hover:bg-white/12'
                    : 'bg-white dark:bg-[#1f2228] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-emerald-700/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Node-Based Flow Canvas */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Prompt Ribbon */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
            variant === 'showcase'
              ? 'border-emerald-500/25 bg-emerald-950/30 text-emerald-100'
              : 'border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-100'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Mic className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-mono text-[11px] uppercase tracking-wider opacity-70 shrink-0">
              Trigger:
            </span>
            <span className="font-medium truncate">{scenario.inputCommand}</span>
          </div>
          {onOpenAssistant && (
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap cursor-pointer"
            >
              Run in AI Assistant <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Desktop Interactive SVG Graph + Module Cards */}
        <div className="relative">
          {/* SVG Connecting Data Streams (Desktop & Tablet) */}
          <svg
            viewBox="0 0 900 300"
            className="hidden md:block w-full h-[270px] overflow-visible select-none"
            aria-label="AI System Flow Diagram connecting Orchestrator to Inventory, Sales, and Ledger AI modules"
          >
            <defs>
              <linearGradient id="flowActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id="flowMutedGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#64748b" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#64748b" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            {/* Input -> Orchestrator */}
            <path
              d="M 165 150 C 215 150, 225 150, 270 150"
              fill="none"
              stroke="url(#flowActiveGrad)"
              strokeWidth="2.5"
              className="animate-dash-flow"
            />

            {/* Orchestrator -> Inventory AI (Top) */}
            <path
              d="M 435 130 C 490 130, 505 55, 570 55"
              fill="none"
              stroke={isInventoryActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isInventoryActive ? '2.5' : '1.5'}
              className={isInventoryActive ? 'animate-dash-flow' : undefined}
            />

            {/* Orchestrator -> Sales POS AI (Middle) */}
            <path
              d="M 435 150 C 495 150, 510 150, 570 150"
              fill="none"
              stroke={isSalesActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isSalesActive ? '2.5' : '1.5'}
              className={isSalesActive ? 'animate-dash-flow' : undefined}
            />

            {/* Orchestrator -> Ledger & Udhaar AI (Bottom) */}
            <path
              d="M 435 170 C 490 170, 505 245, 570 245"
              fill="none"
              stroke={isLedgerActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isLedgerActive ? '2.5' : '1.5'}
              className={isLedgerActive ? 'animate-dash-flow' : undefined}
            />

            {/* Modules -> Atomic Commit Node */}
            <path
              d="M 745 55 C 790 55, 790 132, 815 142"
              fill="none"
              stroke={isInventoryActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isInventoryActive ? '2' : '1.25'}
              className={isInventoryActive ? 'animate-dash-flow' : undefined}
            />
            <path
              d="M 745 150 L 815 150"
              fill="none"
              stroke={isSalesActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isSalesActive ? '2' : '1.25'}
              className={isSalesActive ? 'animate-dash-flow' : undefined}
            />
            <path
              d="M 745 245 C 790 245, 790 168, 815 158"
              fill="none"
              stroke={isLedgerActive ? 'url(#flowActiveGrad)' : 'url(#flowMutedGrad)'}
              strokeWidth={isLedgerActive ? '2' : '1.25'}
              className={isLedgerActive ? 'animate-dash-flow' : undefined}
            />

            {/* Inter-module collaboration vertical link */}
            <path
              d="M 657 92 L 657 112 M 657 188 L 657 208"
              fill="none"
              stroke="#10b981"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          </svg>

          {/* Overlay Nodes positioned accurately on md+ and stacked cleanly on mobile */}
          <div className="md:absolute md:inset-0 grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center pointer-events-none">
            {/* Node 1: Multimodal Input */}
            <motion.div
              key={`input-${selectedId}`}
              initial={{ opacity: 0.7, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto md:col-span-2 rounded-xl border p-3 ${
                variant === 'showcase'
                  ? 'border-white/15 bg-[#181b23]'
                  : 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#14161a]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Mic className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Shop Input</span>
              </div>
              <p className="mt-1 text-[11px] opacity-75">Urdu · Voice · Photo</p>
            </motion.div>

            {/* Node 2: Central Intent Router / Orchestrator */}
            <motion.div
              key={`router-${selectedId}`}
              initial={{ opacity: 0.8, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto md:col-span-3 md:col-start-4 rounded-xl border-2 p-3.5 shadow-md ${
                variant === 'showcase'
                  ? 'border-emerald-500/60 bg-gradient-to-br from-emerald-950/90 to-[#181b23]'
                  : 'border-emerald-600/60 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/60 dark:to-[#191b1f]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <Bot className="h-4 w-4" />
                  Intent Orchestrator
                </span>
                <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                  13 Tools
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-snug opacity-85">
                {scenario.routerNote}
              </p>
            </motion.div>

            {/* Column 3: Specialized AI Modules (Inventory, Sales, Ledger) */}
            <div className="pointer-events-auto md:col-span-4 md:col-start-8 flex flex-col gap-2.5">
              {/* Inventory AI Module */}
              <div
                className={`rounded-xl border p-2.5 transition-all ${
                  isInventoryActive
                    ? variant === 'showcase'
                      ? 'border-emerald-400/60 bg-emerald-950/45 shadow-sm'
                      : 'border-emerald-600/50 bg-emerald-50/70 dark:bg-emerald-950/35'
                    : variant === 'showcase'
                    ? 'border-white/10 bg-[#171a21] opacity-60'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#14161a] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Package className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Inventory AI
                  </span>
                  <span className="font-mono text-[10px] tabular-nums opacity-80">
                    {productCount} SKUs · {lowStockCount} low
                  </span>
                </div>
                <p className="mt-1 text-[11px] opacity-80 truncate">{scenario.inventoryTrace}</p>
              </div>

              {/* Sales POS AI Module */}
              <div
                className={`rounded-xl border p-2.5 transition-all ${
                  isSalesActive
                    ? variant === 'showcase'
                      ? 'border-amber-400/60 bg-amber-950/30 shadow-sm'
                      : 'border-amber-600/50 bg-amber-50/70 dark:bg-amber-950/25'
                    : variant === 'showcase'
                    ? 'border-white/10 bg-[#171a21] opacity-60'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#14161a] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <ShoppingBag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    Sales POS AI
                  </span>
                  <span className="font-mono text-[10px] tabular-nums opacity-80" dir="ltr">
                    {todaySalesCount} sales · {formatPkr(todaySalesPkr)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] opacity-80 truncate">{scenario.salesTrace}</p>
              </div>

              {/* Ledger & Udhaar AI Module */}
              <div
                className={`rounded-xl border p-2.5 transition-all ${
                  isLedgerActive
                    ? variant === 'showcase'
                      ? 'border-sky-400/60 bg-sky-950/35 shadow-sm'
                      : 'border-sky-600/50 bg-sky-50/70 dark:bg-sky-950/25'
                    : variant === 'showcase'
                    ? 'border-white/10 bg-[#171a21] opacity-60'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#14161a] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Users className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    Ledger &amp; Udhaar AI
                  </span>
                  <span className="font-mono text-[10px] tabular-nums opacity-80" dir="ltr">
                    {formatPkr(totalUdhaarPkr)} · {draftPoCount} PO
                  </span>
                </div>
                <p className="mt-1 text-[11px] opacity-80 truncate">{scenario.ledgerTrace}</p>
              </div>
            </div>

            {/* Node 4: Atomic Commit & Offline Sync */}
            <div
              className={`pointer-events-auto md:col-span-1 md:col-start-12 rounded-xl border p-2.5 flex md:flex-col items-center justify-between md:justify-center text-center gap-1.5 ${
                variant === 'showcase'
                  ? 'border-emerald-500/35 bg-[#181b23]'
                  : 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#14161a]'
              }`}
            >
              <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[10px] font-semibold leading-tight">
                Firestore + IDB
              </span>
            </div>
          </div>
        </div>

        {/* Commit Confirmation Footer */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs ${
            variant === 'showcase'
              ? 'bg-white/5 text-slate-300'
              : 'bg-slate-100/80 dark:bg-[#14161a] text-slate-600 dark:text-[#9aa0ab]'
          }`}
        >
          <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
            ✓ {scenario.commitResult}
          </span>
          <span className="text-[11px] opacity-80">
            Human-in-the-loop approval prevents silent ledger mutations
          </span>
        </div>
      </div>
    </div>
  );
};
