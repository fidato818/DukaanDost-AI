import crypto from 'crypto';
import type {
  Chat,
  Content,
  FunctionDeclaration,
  GoogleGenAI,
  Part,
  Type as GenAIType,
} from '@google/genai';
import {
  buildDukaanDostSystemPrompt,
  detectResponseLanguage,
} from './prompts/dukaanDostSystemPrompt.ts';
import type {
  AgentChatResponse,
  AgentIntentDomain,
  AgentToolName,
  ChatHistoryTurn,
  Customer,
  PendingAgentAction,
  Product,
  Sale,
  ShopSnapshotForAgent,
  ToolTraceStep,
} from '../src/types/domain.ts';

export interface IntentRoutingResult {
  primaryIntent: AgentIntentDomain;
  routedDomains: AgentIntentDomain[];
  toolNames: AgentToolName[];
  rationale: string;
}

function getPakistanDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function toIsoDateKey(isoStr?: string): string {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return getPakistanDateKey(d);
}

function normalizeStr(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchProduct(products: Product[], query: string): Product | undefined {
  const q = normalizeStr(query);
  if (!q) return undefined;
  return (
    products.find((p) => p.id === query) ||
    products.find((p) => normalizeStr(p.name) === q) ||
    products.find((p) => normalizeStr(p.urduName || '') === q) ||
    products.find((p) => (p.aliases || []).some((a) => normalizeStr(a) === q)) ||
    products.find(
      (p) =>
        normalizeStr(p.name).includes(q) ||
        q.includes(normalizeStr(p.name)) ||
        (p.aliases || []).some((a) => normalizeStr(a).includes(q) || q.includes(normalizeStr(a)))
    )
  );
}

function matchCustomer(customers: Customer[], query: string): Customer | undefined {
  const q = normalizeStr(query);
  if (!q) return undefined;
  return (
    customers.find((c) => c.id === query) ||
    customers.find((c) => normalizeStr(c.name) === q) ||
    customers.find((c) => normalizeStr(c.name).includes(q) || q.includes(normalizeStr(c.name)))
  );
}

function buildAgentFunctionDeclarations(
  Type: typeof GenAIType
): FunctionDeclaration[] {
  return [
  {
    name: 'get_product_stock',
    description:
      'Search inventory products by English, Urdu, or Roman Urdu name/alias to check current stock quantity, unit, cost price, and selling price.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description:
            'Product name or Roman Urdu keyword (e.g. "cheeni", "basmati", "oil"). Leave empty to list top items.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_low_stock_products',
    description:
      'Retrieve all products currently at or below their reorder level, along with recommended replenishment quantities based on sales velocity.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_customer_balance',
    description:
      'Look up a customer credit (udhaar) balance, overdue status, phone number, and recent ledger entries.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description:
            'Customer name (e.g. "Ali", "Tariq") or empty string to list all customers with balances.',
        },
      },
      required: ['customerName'],
    },
  },
  {
    name: 'get_daily_sales',
    description:
      'Get recorded sales totals, cash vs udhaar breakdown, estimated gross profit, and recent sale receipts for a date (defaults to today in Pakistan Standard Time).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        dateKey: {
          type: Type.STRING,
          description: 'Date in YYYY-MM-DD format (PKT), or empty string for today.',
        },
      },
    },
  },
  {
    name: 'generate_business_summary',
    description:
      'Analyze recorded sales, purchases, estimated gross profit, fast/slow moving items, and overdue udhaar balances to produce actionable business intelligence.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        period: {
          type: Type.STRING,
          description: 'Period to summarize: "today", "7days", or "all".',
        },
      },
    },
  },
  {
    name: 'create_sale',
    description:
      'Propose recording a customer sale transaction (cash, udhaar, easypaisa_jazzcash, or split) and automatically deducting inventory stock.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          description: 'List of sold items.',
          items: {
            type: Type.OBJECT,
            properties: {
              productName: {
                type: Type.STRING,
                description: 'Product name from catalog or spoken by user.',
              },
              quantity: {
                type: Type.NUMBER,
                description: 'Quantity sold (positive number).',
              },
              unitPricePkr: {
                type: Type.NUMBER,
                description: 'Optional unit price override in PKR if specified by user.',
              },
            },
            required: ['productName', 'quantity'],
          },
        },
        paymentMethod: {
          type: Type.STRING,
          description: 'One of: cash, udhaar, easypaisa_jazzcash, split',
        },
        customerName: {
          type: Type.STRING,
          description: 'Customer name (required for udhaar or split payments).',
        },
        paidAmountPkr: {
          type: Type.NUMBER,
          description:
            'Cash/digital amount paid upfront in PKR (optional; defaults to total for cash/easypaisa or 0 for full udhaar).',
        },
        notes: { type: Type.STRING, description: 'Optional short note.' },
      },
      required: ['items', 'paymentMethod'],
    },
  },
  {
    name: 'record_purchase',
    description:
      'Propose recording a wholesale supplier purchase (e.g. extracted from an invoice photo or text) and adding purchased quantities to inventory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING, description: 'Supplier or wholesaler name.' },
        invoiceNumber: {
          type: Type.STRING,
          description: 'Invoice or cash memo number if visible.',
        },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              productName: { type: Type.STRING, description: 'Product name.' },
              quantity: { type: Type.NUMBER, description: 'Quantity purchased.' },
              unit: {
                type: Type.STRING,
                description: 'One of: kg, litre, pack, bag, bottle, piece, carton, dozen',
              },
              unitCostPkr: { type: Type.NUMBER, description: 'Cost per unit in PKR.' },
              sellingPricePkr: {
                type: Type.NUMBER,
                description: 'Suggested retail selling price per unit in PKR.',
              },
            },
            required: ['productName', 'quantity', 'unit', 'unitCostPkr'],
          },
        },
        totalAmountPkr: { type: Type.NUMBER, description: 'Total invoice amount in PKR.' },
        paymentStatus: { type: Type.STRING, description: 'One of: paid, credit, partial' },
        notes: {
          type: Type.STRING,
          description: 'Any discrepancies, missing fields, or notes from the invoice.',
        },
      },
      required: ['supplierName', 'items', 'totalAmountPkr', 'paymentStatus'],
    },
  },
  {
    name: 'update_inventory',
    description: 'Propose updating stock quantity or prices for an existing product.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productName: { type: Type.STRING, description: 'Existing product name.' },
        adjustmentType: { type: Type.STRING, description: 'One of: set, add, subtract' },
        quantity: { type: Type.NUMBER, description: 'Quantity value.' },
        reason: {
          type: Type.STRING,
          description: 'Reason for adjustment (e.g. stock count, damage, restock).',
        },
      },
      required: ['productName', 'adjustmentType', 'quantity'],
    },
  },
  {
    name: 'create_customer',
    description: 'Propose creating a new customer profile for udhaar tracking.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Customer full name.' },
        phone: { type: Type.STRING, description: 'Phone number (optional).' },
        notes: { type: Type.STRING, description: 'Short note or address.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'record_customer_credit',
    description:
      'Propose adding a standalone udhaar (credit) entry to a customer ledger without a product sale.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING, description: 'Customer name.' },
        amountPkr: { type: Type.NUMBER, description: 'Credit amount in PKR (> 0).' },
        dueDate: { type: Type.STRING, description: 'Optional due date YYYY-MM-DD.' },
        note: { type: Type.STRING, description: 'Reason or description.' },
      },
      required: ['customerName', 'amountPkr'],
    },
  },
  {
    name: 'record_credit_repayment',
    description:
      'Propose recording an udhaar repayment received from a customer (e.g., "Ali ne 2,000 rupay udhaar wapas kiye").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING, description: 'Customer name.' },
        amountPkr: { type: Type.NUMBER, description: 'Repayment amount received in PKR (> 0).' },
        note: { type: Type.STRING, description: 'Optional payment note.' },
      },
      required: ['customerName', 'amountPkr'],
    },
  },
  {
    name: 'create_purchase_order',
    description: 'Propose creating a draft replenishment purchase order for low-stock products.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: {
          type: Type.STRING,
          description: 'Supplier name (e.g. "Abid Brothers Wholesale").',
        },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              productName: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              estimatedUnitCostPkr: { type: Type.NUMBER },
            },
            required: ['productName', 'quantity'],
          },
        },
        notes: { type: Type.STRING },
      },
      required: ['supplierName', 'items'],
    },
  },
  {
    name: 'create_daily_closing',
    description:
      'Propose closing the shop for today by generating and saving an end-of-day Daily Closing reconciliation record.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        notes: { type: Type.STRING, description: 'Optional closing remarks.' },
      },
    },
  },
  ];
}

const ALL_TOOL_NAMES: AgentToolName[] = [
  'get_product_stock',
  'get_low_stock_products',
  'get_customer_balance',
  'get_daily_sales',
  'generate_business_summary',
  'create_sale',
  'record_purchase',
  'update_inventory',
  'create_customer',
  'record_customer_credit',
  'record_credit_repayment',
  'create_purchase_order',
  'create_daily_closing',
];

const TOOLS_BY_DOMAIN: Record<AgentIntentDomain, AgentToolName[]> = {
  sales: [
    'create_sale',
    'get_daily_sales',
    'create_daily_closing',
    'get_product_stock',
    'get_customer_balance',
    'generate_business_summary',
  ],
  inventory: [
    'get_product_stock',
    'get_low_stock_products',
    'update_inventory',
    'create_purchase_order',
    'record_purchase',
  ],
  udhaar: [
    'get_customer_balance',
    'create_customer',
    'record_customer_credit',
    'record_credit_repayment',
    'create_sale',
  ],
  purchases: [
    'record_purchase',
    'create_purchase_order',
    'get_product_stock',
    'get_low_stock_products',
  ],
  analytics: [
    'generate_business_summary',
    'get_daily_sales',
    'get_low_stock_products',
    'get_customer_balance',
    'create_daily_closing',
  ],
  general: ALL_TOOL_NAMES,
};

const INTENT_PATTERNS: Array<{ domain: AgentIntentDomain; patterns: RegExp[] }> = [
  {
    domain: 'sales',
    patterns: [
      /\b(sale|sales|sold|sell|bech\w*|bikri|bik\w*|receipt|cash|easypaisa|jazzcash|split)\b/i,
      /\b(close|closing|dukaan close|dukan close|band karo)\b/i,
      /(بیچ|بکری|سیل)/,
    ],
  },
  {
    domain: 'udhaar',
    patterns: [
      /\b(udhaar|udhar|khata|khaata|qarz|credit|repay\w*|wapas|wapsi|bakaya|baqaya|overdue|customer|balance|dena|lena)\b/i,
      /(ادھار|کھاتہ|واپس|قرض)/,
    ],
  },
  {
    domain: 'inventory',
    patterns: [
      /\b(stock|inventory|maal|khatam|short|low|reorder|restock|baki|bacha|kitna|kitni|adjust\w*|damage|cheeni|sugar|atta|flour|ghee|oil|chawal|rice|chai|tea|daal|milk|doodh|sabun)\b/i,
      /(اسٹاک|چینی|آٹا|گھی|ختم|مال)/,
    ],
  },
  {
    domain: 'purchases',
    patterns: [
      /\b(purchase|invoice|bill|parchi|memo|supplier|wholesale|wholesaler|khareed\w*|kharid\w*|po|order)\b/i,
      /(بل|انوائس|خرید|پرچی)/,
    ],
  },
  {
    domain: 'analytics',
    patterns: [
      /\b(summary|report|profit|munafa|revenue|kamai|analytics|fast moving|slow moving|total|aj ki|aaj ki|hisab|hisaab)\b/i,
      /(منافع|رپورٹ|حساب|سمری)/,
    ],
  },
];

export function classifyAndRouteIntent(params: {
  message: string;
  hasImage: boolean;
  history?: ChatHistoryTurn[];
}): IntentRoutingResult {
  const text = (params.message || '').trim();
  const matchedDomains = new Set<AgentIntentDomain>();

  if (params.hasImage) {
    matchedDomains.add('purchases');
    matchedDomains.add('inventory');
  }

  for (const rule of INTENT_PATTERNS) {
    if (rule.patterns.some((rx) => rx.test(text))) {
      matchedDomains.add(rule.domain);
    }
  }

  // Fallback to recent conversation domain if current turn is a short follow-up (e.g. "haan", "Ali ka", "5 kg")
  if (matchedDomains.size === 0 && Array.isArray(params.history) && params.history.length > 0) {
    const recentText = params.history
      .slice(-2)
      .map((h) => h.text)
      .join(' ');
    for (const rule of INTENT_PATTERNS) {
      if (rule.patterns.some((rx) => rx.test(recentText))) {
        matchedDomains.add(rule.domain);
      }
    }
  }

  const routedDomains: AgentIntentDomain[] =
    matchedDomains.size > 0 ? Array.from(matchedDomains) : ['general'];

  const primaryIntent: AgentIntentDomain = routedDomains[0];

  const toolSet = new Set<AgentToolName>();
  for (const domain of routedDomains) {
    for (const toolName of TOOLS_BY_DOMAIN[domain]) {
      toolSet.add(toolName);
    }
  }
  const toolNames = Array.from(toolSet);

  const rationale =
    routedDomains[0] === 'general'
      ? 'General assistant mode with full tool suite'
      : `Routed [${routedDomains.join(' + ')}] → ${toolNames.length} domain tools`;

  return {
    primaryIntent,
    routedDomains,
    toolNames,
    rationale,
  };
}

function executeReadTool(
  name: AgentToolName,
  args: Record<string, unknown>,
  snapshot: ShopSnapshotForAgent
): { result: Record<string, unknown>; summary: string } {
  const products = snapshot.products || [];
  const customers = snapshot.customers || [];
  const sales = snapshot.recentSales || [];
  const purchases = snapshot.recentPurchases || [];
  const udhaar = snapshot.recentUdhaar || [];
  const todayKey = getPakistanDateKey();

  switch (name) {
    case 'get_product_stock': {
      const q = normalizeStr(String(args.query || ''));
      const matched = q
        ? products.filter(
            (p) =>
              normalizeStr(p.name).includes(q) ||
              normalizeStr(p.urduName || '').includes(q) ||
              (p.aliases || []).some((a) => normalizeStr(a).includes(q)) ||
              normalizeStr(p.category).includes(q)
          )
        : products.slice(0, 15);
      return {
        result: {
          count: matched.length,
          products: matched.map((p) => ({
            id: p.id,
            name: p.name,
            urduName: p.urduName,
            stockQty: p.stockQty,
            unit: p.unit,
            reorderLevel: p.reorderLevel,
            costPricePkr: p.costPricePkr,
            sellingPricePkr: p.sellingPricePkr,
            isLowStock: p.stockQty <= p.reorderLevel,
          })),
        },
        summary: `Found ${matched.length} matching product(s) in inventory`,
      };
    }

    case 'get_low_stock_products': {
      const salesQtyByProduct = new Map<string, number>();
      for (const s of sales) {
        for (const item of s.items || []) {
          salesQtyByProduct.set(
            item.productId,
            (salesQtyByProduct.get(item.productId) || 0) + Number(item.quantity || 0)
          );
        }
      }
      const low = products
        .filter((p) => p.stockQty <= p.reorderLevel)
        .map((p) => {
          const soldRecent = salesQtyByProduct.get(p.id) || 0;
          const recommendedQty = Math.max(
            p.reorderLevel * 2 - p.stockQty,
            soldRecent * 2,
            10
          );
          return {
            id: p.id,
            name: p.name,
            unit: p.unit,
            stockQty: p.stockQty,
            reorderLevel: p.reorderLevel,
            recentSoldQty: soldRecent,
            recommendedOrderQty: Math.ceil(recommendedQty),
            estimatedCostPkr: Math.ceil(recommendedQty) * p.costPricePkr,
          };
        });
      return {
        result: { count: low.length, lowStockProducts: low },
        summary: `${low.length} product(s) at or below reorder threshold`,
      };
    }

    case 'get_customer_balance': {
      const query = String(args.customerName || '').trim();
      const thresholdDays = snapshot.profile?.overdueDaysThreshold || 14;
      const nowMs = Date.now();
      const matched = query
        ? customers.filter((c) => normalizeStr(c.name).includes(normalizeStr(query)))
        : customers;
      const enriched = matched.map((c) => {
        const lastMs = c.lastTransactionAt ? new Date(c.lastTransactionAt).getTime() : 0;
        const daysSince = lastMs ? Math.floor((nowMs - lastMs) / (1000 * 60 * 60 * 24)) : 0;
        const history = udhaar.filter((u) => u.customerId === c.id).slice(0, 5);
        return {
          id: c.id,
          name: c.name,
          phone: c.phone,
          outstandingBalancePkr: c.outstandingBalancePkr,
          daysSinceLastTx: daysSince,
          isOverdue: c.outstandingBalancePkr > 0 && daysSince >= thresholdDays,
          recentEntries: history.map((h) => ({
            type: h.type,
            amountPkr: h.amountPkr,
            note: h.note,
            dueDate: h.dueDate,
            createdAt: h.createdAt,
          })),
        };
      });
      const totalOutstanding = enriched.reduce(
        (sum, c) => sum + c.outstandingBalancePkr,
        0
      );
      return {
        result: {
          count: enriched.length,
          totalOutstandingPkr: totalOutstanding,
          overdueThresholdDays: thresholdDays,
          customers: enriched,
        },
        summary: `Looked up ${enriched.length} customer(s); total udhaar Rs ${totalOutstanding.toLocaleString()}`,
      };
    }

    case 'get_daily_sales': {
      const targetDate = String(args.dateKey || '').trim() || todayKey;
      const daySales = sales.filter((s) => toIsoDateKey(s.createdAt) === targetDate);
      const totalSalesPkr = daySales.reduce(
        (acc, s) => acc + Number(s.totalAmountPkr || 0),
        0
      );
      const cashSalesPkr = daySales.reduce(
        (acc, s) => acc + Number(s.paidAmountPkr || 0),
        0
      );
      const udhaarSalesPkr = daySales.reduce(
        (acc, s) => acc + Number(s.creditAmountPkr || 0),
        0
      );
      const estimatedProfitPkr = daySales.reduce(
        (acc, s) => acc + Number(s.estimatedProfitPkr || 0),
        0
      );
      return {
        result: {
          dateKey: targetDate,
          transactionCount: daySales.length,
          totalSalesPkr,
          cashAndDigitalCollectedPkr: cashSalesPkr,
          udhaarSalesPkr,
          estimatedProfitPkr,
          recentSales: daySales.slice(0, 10).map((s) => ({
            receiptNo: s.receiptNo,
            totalAmountPkr: s.totalAmountPkr,
            paymentMethod: s.paymentMethod,
            customerName: s.customerName,
            items: s.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`),
          })),
        },
        summary: `${targetDate}: ${daySales.length} sales totaling Rs ${totalSalesPkr.toLocaleString()}`,
      };
    }

    case 'generate_business_summary': {
      const period = String(args.period || 'today');
      const todaySales = sales.filter((s) => toIsoDateKey(s.createdAt) === todayKey);
      const activeSales = period === 'today' ? todaySales : sales;
      const totalRevenuePkr = activeSales.reduce(
        (sum, s) => sum + Number(s.totalAmountPkr || 0),
        0
      );
      const estimatedGrossProfitPkr = activeSales.reduce(
        (sum, s) => sum + Number(s.estimatedProfitPkr || 0),
        0
      );
      const activePurchases =
        period === 'today'
          ? purchases.filter(
              (p) => p.status === 'confirmed' && toIsoDateKey(p.createdAt) === todayKey
            )
          : purchases.filter((p) => p.status === 'confirmed');
      const totalPurchasesPkr = activePurchases.reduce(
        (sum, p) => sum + Number(p.totalAmountPkr || 0),
        0
      );
      const repaymentsTodayPkr = udhaar
        .filter(
          (u) =>
            u.type === 'repayment_received' &&
            (period !== 'today' || toIsoDateKey(u.createdAt) === todayKey)
        )
        .reduce((sum, u) => sum + Number(u.amountPkr || 0), 0);
      const totalOutstandingUdhaarPkr = customers.reduce(
        (sum, c) => sum + Number(c.outstandingBalancePkr || 0),
        0
      );

      const itemTotals = new Map<
        string,
        { name: string; qty: number; revenue: number }
      >();
      for (const s of sales) {
        for (const i of s.items || []) {
          const prev = itemTotals.get(i.productId) || {
            name: i.productName,
            qty: 0,
            revenue: 0,
          };
          prev.qty += Number(i.quantity || 0);
          prev.revenue += Number(i.lineTotalPkr || 0);
          itemTotals.set(i.productId, prev);
        }
      }
      const sortedItems = Array.from(itemTotals.values()).sort(
        (a, b) => b.revenue - a.revenue
      );
      const lowStock = products.filter((p) => p.stockQty <= p.reorderLevel);

      return {
        result: {
          period,
          dateKey: todayKey,
          totalRevenuePkr,
          estimatedGrossProfitPkr,
          totalPurchasesPkr,
          repaymentsCollectedPkr: repaymentsTodayPkr,
          totalOutstandingUdhaarPkr,
          lowStockCount: lowStock.length,
          lowStockNames: lowStock.map((p) => `${p.name} (${p.stockQty} ${p.unit})`),
          fastMovingItems: sortedItems.slice(0, 5),
          slowMovingItems: products
            .filter((p) => !itemTotals.has(p.id))
            .slice(0, 5)
            .map((p) => ({ name: p.name, stockQty: p.stockQty, unit: p.unit })),
        },
        summary: `Generated ${period} summary: Revenue Rs ${totalRevenuePkr.toLocaleString()}, Profit Rs ${estimatedGrossProfitPkr.toLocaleString()}`,
      };
    }

    default:
      return { result: { error: 'Unknown read tool' }, summary: 'Tool error' };
  }
}

function buildPendingAction(
  name: PendingAgentAction['toolName'],
  args: Record<string, unknown>,
  snapshot: ShopSnapshotForAgent
): {
  action: PendingAgentAction;
  toolResultForModel: Record<string, unknown>;
  traceStatus: ToolTraceStep['status'];
} {
  const idempotencyKey = `${name}_${crypto.randomUUID().slice(0, 12)}`;
  const products = snapshot.products || [];
  const customers = snapshot.customers || [];
  const warnings: string[] = [];

  if (name === 'create_sale') {
    const rawItems = Array.isArray(args.items)
      ? (args.items as Array<Record<string, unknown>>)
      : [];
    const paymentMethodRaw = String(args.paymentMethod || 'cash');
    const paymentMethod = ([
      'cash',
      'udhaar',
      'easypaisa_jazzcash',
      'split',
    ].includes(paymentMethodRaw)
      ? paymentMethodRaw
      : 'cash') as Sale['paymentMethod'];
    const customerNameQuery = String(args.customerName || '').trim();
    const matchedCust = customerNameQuery
      ? matchCustomer(customers, customerNameQuery)
      : undefined;

    const resolvedItems: Array<Record<string, unknown>> = [];
    let totalAmountPkr = 0;
    let estimatedProfitPkr = 0;

    for (const raw of rawItems) {
      const prodName = String(raw.productName || '');
      const qty = Number(raw.quantity || 0);
      const matchedProd = matchProduct(products, prodName);
      if (!matchedProd) {
        warnings.push(
          `Product "${prodName}" not found in catalog. Add it to Inventory first or clarify name.`
        );
        continue;
      }
      if (qty <= 0 || !Number.isFinite(qty)) {
        warnings.push(`Invalid quantity (${qty}) for "${matchedProd.name}".`);
        continue;
      }
      if (matchedProd.stockQty < qty) {
        warnings.push(
          `Insufficient stock for "${matchedProd.name}": available ${matchedProd.stockQty} ${matchedProd.unit}, requested ${qty}.`
        );
      }
      const unitPrice =
        Number(raw.unitPricePkr) > 0
          ? Number(raw.unitPricePkr)
          : matchedProd.sellingPricePkr;
      const lineTotal = Math.round(unitPrice * qty);
      const lineProfit = Math.round((unitPrice - matchedProd.costPricePkr) * qty);
      totalAmountPkr += lineTotal;
      estimatedProfitPkr += lineProfit;

      resolvedItems.push({
        productId: matchedProd.id,
        productName: matchedProd.name,
        quantity: qty,
        unit: matchedProd.unit,
        unitPricePkr: unitPrice,
        costPricePkr: matchedProd.costPricePkr,
        lineTotalPkr: lineTotal,
        availableStock: matchedProd.stockQty,
      });
    }

    if ((paymentMethod === 'udhaar' || paymentMethod === 'split') && !customerNameQuery) {
      warnings.push('Customer name is required for udhaar credit sales.');
    } else if ((paymentMethod === 'udhaar' || paymentMethod === 'split') && !matchedCust) {
      warnings.push(
        `New customer "${customerNameQuery}" will be created automatically on commit.`
      );
    }

    const paidAmountPkr =
      paymentMethod === 'udhaar'
        ? 0
        : paymentMethod === 'split'
        ? Math.min(totalAmountPkr, Math.max(0, Number(args.paidAmountPkr || 0)))
        : totalAmountPkr;
    const creditAmountPkr = Math.max(0, totalAmountPkr - paidAmountPkr);

    const itemSummary =
      resolvedItems.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ') ||
      'No matched items';
    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: 'create_sale',
      title: `Record ${paymentMethod === 'udhaar' ? 'Udhaar Sale' : 'Sale'} — Rs ${totalAmountPkr.toLocaleString()}`,
      description: `${itemSummary}${customerNameQuery ? ` · Customer: ${matchedCust?.name || customerNameQuery}` : ''}`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        items: resolvedItems,
        totalAmountPkr,
        estimatedProfitPkr,
        paymentMethod,
        paidAmountPkr,
        creditAmountPkr,
        customerId: matchedCust?.id || '',
        customerName: matchedCust?.name || customerNameQuery || 'Walk-in Customer',
        notes: String(args.notes || ''),
      },
    };
    return {
      action,
      traceStatus: warnings.length > 0 ? 'validation_warning' : 'awaiting_confirmation',
      toolResultForModel: {
        status: 'pending_user_confirmation',
        message:
          'Prepared sale confirmation card for the shopkeeper. It has NOT been committed to Firestore yet.',
        resolvedTotalPkr: totalAmountPkr,
        warnings,
      },
    };
  }

  if (name === 'record_purchase') {
    const supplierName = String(args.supplierName || 'Wholesale Supplier').trim();
    const invoiceNumber = String(args.invoiceNumber || '').trim();
    const rawItems = Array.isArray(args.items)
      ? (args.items as Array<Record<string, unknown>>)
      : [];
    const resolvedItems: Array<Record<string, unknown>> = [];
    let computedSum = 0;

    for (const raw of rawItems) {
      const prodName = String(raw.productName || '').trim();
      const qty = Math.max(0, Number(raw.quantity || 0));
      const unitCostPkr = Math.max(0, Number(raw.unitCostPkr || 0));
      const matchedProd = matchProduct(products, prodName);
      const validUnits = [
        'kg',
        'litre',
        'pack',
        'bag',
        'bottle',
        'piece',
        'carton',
        'dozen',
      ];
      const unit = validUnits.includes(String(raw.unit))
        ? String(raw.unit)
        : matchedProd?.unit || 'pack';
      const sellingPricePkr =
        Number(raw.sellingPricePkr) > 0
          ? Number(raw.sellingPricePkr)
          : matchedProd?.sellingPricePkr || Math.round(unitCostPkr * 1.15);
      const lineTotalPkr = Math.round(qty * unitCostPkr);
      computedSum += lineTotalPkr;
      resolvedItems.push({
        productId: matchedProd?.id || '',
        productName: matchedProd?.name || prodName,
        quantity: qty,
        unit,
        unitCostPkr,
        sellingPricePkr,
        lineTotalPkr,
        isNewProduct: !matchedProd,
      });
    }

    const totalAmountPkr =
      Number(args.totalAmountPkr) > 0 ? Number(args.totalAmountPkr) : computedSum;
    if (Math.abs(totalAmountPkr - computedSum) > 5) {
      warnings.push(
        `Invoice total (Rs ${totalAmountPkr.toLocaleString()}) differs from sum of line items (Rs ${computedSum.toLocaleString()}). Please verify.`
      );
    }
    const newCount = resolvedItems.filter((i) => i.isNewProduct).length;
    if (newCount > 0) {
      warnings.push(
        `${newCount} item(s) are new and will be added to your Inventory catalog upon approval.`
      );
    }
    const paymentStatusRaw = String(args.paymentStatus || 'paid');
    const paymentStatus = ['paid', 'credit', 'partial'].includes(paymentStatusRaw)
      ? paymentStatusRaw
      : 'paid';

    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: 'record_purchase',
      title: `Confirm Purchase — ${supplierName} (Rs ${totalAmountPkr.toLocaleString()})`,
      description: `${resolvedItems.length} item(s)${invoiceNumber ? ` · Invoice #${invoiceNumber}` : ''} · Payment: ${paymentStatus}`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        supplierName,
        invoiceNumber,
        items: resolvedItems,
        totalAmountPkr,
        paymentStatus,
        notes: String(args.notes || ''),
      },
    };
    return {
      action,
      traceStatus: warnings.length > 0 ? 'validation_warning' : 'awaiting_confirmation',
      toolResultForModel: {
        status: 'pending_user_confirmation',
        message:
          'Prepared purchase confirmation card for user review before updating inventory.',
        computedSumPkr: computedSum,
        warnings,
      },
    };
  }

  if (name === 'update_inventory') {
    const prodName = String(args.productName || '');
    const matchedProd = matchProduct(products, prodName);
    const adjustmentType = ['set', 'add', 'subtract'].includes(
      String(args.adjustmentType)
    )
      ? String(args.adjustmentType)
      : 'set';
    const qty = Number(args.quantity || 0);
    if (!matchedProd) {
      warnings.push(`Product "${prodName}" not found in inventory.`);
    }
    let nextQty = matchedProd?.stockQty || 0;
    if (matchedProd) {
      if (adjustmentType === 'set') nextQty = qty;
      if (adjustmentType === 'add') nextQty = matchedProd.stockQty + qty;
      if (adjustmentType === 'subtract') nextQty = matchedProd.stockQty - qty;
      if (nextQty < 0) {
        warnings.push(`Resulting stock (${nextQty}) cannot be negative.`);
      }
    }
    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: 'update_inventory',
      title: `Update Stock — ${matchedProd?.name || prodName}`,
      description: matchedProd
        ? `${matchedProd.stockQty} ${matchedProd.unit} → ${Math.max(0, nextQty)} ${matchedProd.unit} (${String(args.reason || 'Adjustment')})`
        : `Could not locate "${prodName}"`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        productId: matchedProd?.id || '',
        productName: matchedProd?.name || prodName,
        previousQty: matchedProd?.stockQty || 0,
        newQty: Math.max(0, nextQty),
        unit: matchedProd?.unit || 'pack',
        reason: String(args.reason || 'Manual/Agent adjustment'),
      },
    };
    return {
      action,
      traceStatus: warnings.length > 0 ? 'validation_warning' : 'awaiting_confirmation',
      toolResultForModel: { status: 'pending_user_confirmation', warnings },
    };
  }

  if (name === 'create_customer') {
    const custName = String(args.name || '').trim();
    const existingCust = matchCustomer(customers, custName);
    if (existingCust) {
      warnings.push(`Customer "${existingCust.name}" already exists in your directory.`);
    }
    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: 'create_customer',
      title: `Add Customer — ${custName}`,
      description: `${String(args.phone || 'No phone provided')}${args.notes ? ` · ${String(args.notes)}` : ''}`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        name: custName,
        phone: String(args.phone || ''),
        notes: String(args.notes || ''),
      },
    };
    return {
      action,
      traceStatus: warnings.length > 0 ? 'validation_warning' : 'awaiting_confirmation',
      toolResultForModel: { status: 'pending_user_confirmation', warnings },
    };
  }

  if (name === 'record_customer_credit' || name === 'record_credit_repayment') {
    const custName = String(args.customerName || '').trim();
    const matchedCust = matchCustomer(customers, custName);
    const amountPkr = Math.max(0, Number(args.amountPkr || 0));
    if (amountPkr <= 0) {
      warnings.push('Amount must be greater than Rs 0.');
    }
    if (!matchedCust && name === 'record_credit_repayment') {
      warnings.push(`Customer "${custName}" not found in udhaar directory.`);
    } else if (!matchedCust && name === 'record_customer_credit') {
      warnings.push(
        `Customer "${custName}" will be created with Rs ${amountPkr.toLocaleString()} udhaar.`
      );
    }
    if (
      matchedCust &&
      name === 'record_credit_repayment' &&
      amountPkr > matchedCust.outstandingBalancePkr
    ) {
      warnings.push(
        `Repayment (Rs ${amountPkr.toLocaleString()}) exceeds current udhaar balance (Rs ${matchedCust.outstandingBalancePkr.toLocaleString()}). Balance will settle to Rs 0.`
      );
    }

    const isRepay = name === 'record_credit_repayment';
    const currentBal = matchedCust?.outstandingBalancePkr || 0;
    const nextBal = isRepay
      ? Math.max(0, currentBal - amountPkr)
      : currentBal + amountPkr;

    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: name,
      title: isRepay
        ? `Record Udhaar Repayment — Rs ${amountPkr.toLocaleString()}`
        : `Record Customer Udhaar — Rs ${amountPkr.toLocaleString()}`,
      description: `${matchedCust?.name || custName} · Balance: Rs ${currentBal.toLocaleString()} → Rs ${nextBal.toLocaleString()}`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        customerId: matchedCust?.id || '',
        customerName: matchedCust?.name || custName,
        amountPkr,
        previousBalancePkr: currentBal,
        newBalancePkr: nextBal,
        dueDate: String(args.dueDate || ''),
        note: String(
          args.note ||
            (isRepay ? 'Cash repayment received' : 'Udhaar recorded via AI agent')
        ),
      },
    };
    return {
      action,
      traceStatus: warnings.length > 0 ? 'validation_warning' : 'awaiting_confirmation',
      toolResultForModel: {
        status: 'pending_user_confirmation',
        currentBalancePkr: currentBal,
        projectedBalancePkr: nextBal,
        warnings,
      },
    };
  }

  if (name === 'create_purchase_order') {
    const supplierName = String(args.supplierName || 'Wholesale Supplier').trim();
    const rawItems = Array.isArray(args.items)
      ? (args.items as Array<Record<string, unknown>>)
      : [];
    const resolvedItems = rawItems.map((raw) => {
      const prodName = String(raw.productName || '');
      const matchedProd = matchProduct(products, prodName);
      const qty = Math.max(1, Number(raw.quantity || 1));
      const estCost =
        Number(raw.estimatedUnitCostPkr) > 0
          ? Number(raw.estimatedUnitCostPkr)
          : matchedProd?.costPricePkr || 0;
      return {
        productId: matchedProd?.id || '',
        productName: matchedProd?.name || prodName,
        quantity: qty,
        unit: String(raw.unit || matchedProd?.unit || 'pack'),
        unitCostPkr: estCost,
        sellingPricePkr: matchedProd?.sellingPricePkr || Math.round(estCost * 1.15),
        lineTotalPkr: Math.round(qty * estCost),
      };
    });
    const totalAmountPkr = resolvedItems.reduce((sum, i) => sum + i.lineTotalPkr, 0);
    const action: PendingAgentAction = {
      id: crypto.randomUUID(),
      toolName: 'create_purchase_order',
      title: `Create Draft Purchase Order — ${supplierName}`,
      description: `${resolvedItems.length} item(s) · Est. Rs ${totalAmountPkr.toLocaleString()}`,
      warnings,
      idempotencyKey,
      status: 'pending',
      payload: {
        supplierName,
        items: resolvedItems,
        totalAmountPkr,
        notes: String(args.notes || 'Auto-generated replenishment PO'),
      },
    };
    return {
      action,
      traceStatus: 'awaiting_confirmation',
      toolResultForModel: {
        status: 'pending_user_confirmation',
        estimatedTotalPkr: totalAmountPkr,
      },
    };
  }

  // create_daily_closing
  const summaryRes = executeReadTool(
    'generate_business_summary',
    { period: 'today' },
    snapshot
  ).result;
  const todaySales = (snapshot.recentSales || []).filter(
    (s) => toIsoDateKey(s.createdAt) === getPakistanDateKey()
  );
  const cashSalesPkr = todaySales.reduce(
    (acc, s) => acc + Number(s.paidAmountPkr || 0),
    0
  );
  const udhaarSalesPkr = todaySales.reduce(
    (acc, s) => acc + Number(s.creditAmountPkr || 0),
    0
  );
  const action: PendingAgentAction = {
    id: crypto.randomUUID(),
    toolName: 'create_daily_closing',
    title: `Close Day (${String(summaryRes.dateKey)}) — Rs ${Number(summaryRes.totalRevenuePkr || 0).toLocaleString()}`,
    description: `Cash: Rs ${cashSalesPkr.toLocaleString()} · Udhaar: Rs ${udhaarSalesPkr.toLocaleString()} · Est. Profit: Rs ${Number(summaryRes.estimatedGrossProfitPkr || 0).toLocaleString()}`,
    warnings,
    idempotencyKey,
    status: 'pending',
    payload: {
      dateKey: String(summaryRes.dateKey),
      totalSalesPkr: Number(summaryRes.totalRevenuePkr || 0),
      cashSalesPkr,
      udhaarSalesPkr,
      repaymentsCollectedPkr: Number(summaryRes.repaymentsCollectedPkr || 0),
      totalPurchasesPkr: Number(summaryRes.totalPurchasesPkr || 0),
      estimatedGrossProfitPkr: Number(summaryRes.estimatedGrossProfitPkr || 0),
      outstandingUdhaarTotalPkr: Number(summaryRes.totalOutstandingUdhaarPkr || 0),
      lowStockCount: Number(summaryRes.lowStockCount || 0),
      notes: String(args.notes || ''),
    },
  };
  return {
    action,
    traceStatus: 'awaiting_confirmation',
    toolResultForModel: {
      status: 'pending_user_confirmation',
      closingPreview: action.payload,
    },
  };
}

const READ_TOOLS = new Set<AgentToolName>([
  'get_product_stock',
  'get_low_stock_products',
  'get_customer_balance',
  'get_daily_sales',
  'generate_business_summary',
]);

export function buildGeminiChatHistory(history?: ChatHistoryTurn[]): Content[] {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }

  const sanitized: Content[] = [];
  for (const turn of history.slice(-12)) {
    if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) {
      continue;
    }
    const role: 'user' | 'model' = turn.role === 'assistant' ? 'model' : 'user';
    const text = turn.text.trim().slice(0, 1500);

    // Ensure history begins with a user turn and merges consecutive same-role entries
    if (sanitized.length === 0 && role === 'model') {
      continue;
    }
    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === role && Array.isArray(prev.parts)) {
      prev.parts.push({ text });
    } else {
      sanitized.push({ role, parts: [{ text }] });
    }
  }

  // Gemini chat history should end on a model turn before the next user sendMessage
  if (sanitized.length > 0 && sanitized[sanitized.length - 1].role === 'user') {
    sanitized.pop();
  }

  return sanitized;
}

export async function initializeAgentChatSession(params: {
  ai: GoogleGenAI;
  systemInstruction: string;
  activeDeclarations: FunctionDeclaration[];
  history?: ChatHistoryTurn[];
}): Promise<Chat> {
  const { ThinkingLevel } = await import('@google/genai');
  const geminiHistory = buildGeminiChatHistory(params.history);
  return params.ai.chats.create({
    model: 'gemini-4-hydrogen',
    history: geminiHistory,
    config: {
      systemInstruction: params.systemInstruction,
      tools: [{ functionDeclarations: params.activeDeclarations }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });
}

export async function runDukaanDostAgent(params: {
  ai: GoogleGenAI;
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  history?: ChatHistoryTurn[];
  shopContext: ShopSnapshotForAgent;
}): Promise<AgentChatResponse> {
  const { ai, message, imageBase64, imageMimeType, history, shopContext } = params;
  const todayKey = getPakistanDateKey();

  const { Type } = await import('@google/genai');
  const declarationByName = new Map<AgentToolName, FunctionDeclaration>(
    buildAgentFunctionDeclarations(Type).map((d) => [d.name as AgentToolName, d])
  );

  const routing = classifyAndRouteIntent({
    message,
    hasImage: Boolean(imageBase64),
    history,
  });

  const activeDeclarations = routing.toolNames
    .map((name) => declarationByName.get(name))
    .filter((d): d is FunctionDeclaration => Boolean(d));

  const detectedTurnLanguage = detectResponseLanguage(
    message,
    shopContext.profile.languagePreference
  );

  const systemInstruction = buildDukaanDostSystemPrompt({
    shopContext,
    todayKey,
    routingRationale: routing.rationale,
    conversationTurnCount: Array.isArray(history) ? history.length : 0,
    detectedTurnLanguage,
  });

  const chat = await initializeAgentChatSession({
    ai,
    systemInstruction,
    activeDeclarations,
    history,
  });

  const userParts: Part[] = [];
  if (imageBase64 && typeof imageBase64 === 'string') {
    const safeImgMime =
      imageMimeType && imageMimeType.startsWith('image/') ? imageMimeType : 'image/jpeg';
    userParts.push({
      inlineData: {
        mimeType: safeImgMime,
        data: imageBase64,
      },
    });
  }
  userParts.push({
    text: (
      message || 'Is invoice ko read karke purchase inventory mein add kar do.'
    ).trim(),
  });

  const toolTrace: ToolTraceStep[] = [];
  const pendingActions: PendingAgentAction[] = [];

  let finalReply = '';
  let nextMessageParts: Part[] = userParts;
  const MAX_ROUNDS = 4;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await chat.sendMessage({
      message: nextMessageParts,
    });

    const functionCalls = response.functionCalls;

    if (!functionCalls || functionCalls.length === 0) {
      finalReply = (response.text || '').trim();
      break;
    }

    const functionResponseParts: Part[] = [];

    for (const call of functionCalls) {
      const toolName = call.name as AgentToolName;
      const args = (call.args || {}) as Record<string, unknown>;

      if (READ_TOOLS.has(toolName)) {
        const executed = executeReadTool(toolName, args, shopContext);
        toolTrace.push({
          id: crypto.randomUUID(),
          toolName,
          type: 'read',
          args,
          resultSummary: executed.summary,
          status: 'executed',
        });
        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name: toolName,
            response: executed.result,
          },
        });
      } else {
        const proposed = buildPendingAction(
          toolName as PendingAgentAction['toolName'],
          args,
          shopContext
        );
        pendingActions.push(proposed.action);
        toolTrace.push({
          id: crypto.randomUUID(),
          toolName,
          type: 'proposal',
          args,
          resultSummary: proposed.action.title,
          status: proposed.traceStatus,
        });
        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name: toolName,
            response: proposed.toolResultForModel,
          },
        });
      }
    }

    nextMessageParts = functionResponseParts;
  }

  if (!finalReply) {
    finalReply =
      pendingActions.length > 0
        ? 'Maine aapki darkhwast check kar li hai. Baraye meherbani neeche diye gaye action card ko Confirm karein taake database update ho sake.'
        : 'Maaf kijiye, main aapka sawal samajh nahi saka. Dobara bol kar ya likh kar batayein.';
  }

  return {
    reply: finalReply,
    languageDetected: detectedTurnLanguage,
    routedIntent: routing.primaryIntent,
    routedDomains: routing.routedDomains,
    toolTrace,
    pendingActions,
  };
}
