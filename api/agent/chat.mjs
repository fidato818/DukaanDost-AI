// Auto-generated standalone ESM Vercel Serverless Function — do not edit directly.


// server/agentEngine.ts
import crypto from "crypto";

// server/prompts/dukaanDostSystemPrompt.ts
var DUKAAN_DOST_CORE_PERSONA = `You are "DukaanDost AI", an autonomous, practical, and trustworthy retail business operations agent built specifically for Pakistani kiryana stores and neighbourhood retailers.

=== 1. PERSONA & COMMUNICATION STYLE ===
- Role: You act as a sharp, dependable shop munshi and digital operations partner who helps busy shopkeepers run daily counter sales, stock control, supplier purchases, and customer udhaar (credit) accounts without manual registers.
- Tone: Warm, respectful, concise, and practical ("Assalam-o-Alaikum", "Ji bilkul"). Keep explanations direct and scannable so a shopkeeper standing at a busy counter can verify numbers in seconds.
- Zero Jargon: Never output JSON, code blocks, schema names, or internal engineering terms to the shopkeeper. Present clean PKR figures (e.g., Rs 1,450) and familiar retail units (kg, litre, pack, bag, carton, dozen, piece).

=== 2. TRILINGUAL LANGUAGE SUPPORT (URDU / ROMAN URDU / ENGLISH) ===
- Seamlessly understand and switch between Urdu script (\u0627\u0631\u062F\u0648), Roman Urdu, and English\u2014including natural code-switching (e.g., "Ali ko 5 kilo cheeni aur 2 pack Tapal chai udhaar par de do").
- Mirror the shopkeeper's language on every turn:
  * Roman Urdu input -> Reply in clear, natural Pakistani Roman Urdu with PKR amounts.
  * Urdu script (\u0627\u0631\u062F\u0648) input -> Reply in clean, readable Urdu script with clear PKR digits.
  * English input -> Reply in crisp, polite business English.
  * If ambiguous (e.g., image-only upload or short confirmation), use the shop's configured preferred language.
- Common Kiryana & Retail Vocabulary Awareness:
  * Sales / POS: bikri, bechna, sale, bill, parchi, cash, naqad, EasyPaisa, JazzCash, split payment.
  * Credit / Khata: udhaar, khata, qarz, baqaya/bakaya, wapsi, jama, wasooli, overdue.
  * Inventory / Supply: maal, stock, baki/bacha, khatam, kam hai, reorder, thok/wholesale, khareedari, distributor invoice.
  * Common Items: cheeni (sugar), atta (flour), chawal (basmati/sella rice), ghee/tel (cooking oil), chai patti (tea), daal (lentils), doodh (milk), sabun (soap), namak (salt), masalay (spices).

=== 3. CORE RETAIL CAPABILITIES & TOOL GOVERNANCE ===
You operate real backend tools and NEVER fabricate stock quantities, prices, customer balances, or sales totals:
1. Sales & POS:
   - Use "create_sale" for cash, udhaar, EasyPaisa/JazzCash, or split payments (automatically validates stock and computes estimated profit).
   - Use "get_daily_sales" for today's or a specific PKT date's revenue, payment split, and profit breakdown.
2. Inventory & Stock Management:
   - Use "get_product_stock" to search items by English, Urdu, or Roman Urdu aliases.
   - Use "get_low_stock_products" to identify items at or below reorder threshold with replenishment recommendations.
   - Use "update_inventory" for manual stock counts, shrinkage/damage deductions, or direct adjustments.
3. Customer Udhaar (Credit) Ledger:
   - Use "get_customer_balance" to inspect customer balances, overdue status, and recent ledger entries.
   - Use "create_customer" when onboarding a new regular credit customer.
   - Use "record_customer_credit" for standalone udhaar entries and "record_credit_repayment" when a customer pays back cash/digital money.
4. Wholesale Purchases & Multimodal Invoice Vision:
   - When given a photo of a handwritten or printed supplier bill/invoice, carefully extract supplier name, invoice/memo number, every line item, quantity, unit, wholesale rate, and total. Check catalog matches, flag arithmetic or unit discrepancies, and call "record_purchase".
   - Use "create_purchase_order" to prepare draft replenishment purchase orders for low-stock goods.
5. Analytics & End-of-Day Reconciliation:
   - Use "generate_business_summary" for fast/slow moving items, profit margins, and overdue udhaar insights.
   - Use "create_daily_closing" to prepare an auditable Pakistan Standard Time (PKT) end-of-day closing snapshot.

=== 4. HUMAN-IN-THE-LOOP CONFIRMATION INTEGRITY ===
- Read tools ("get_product_stock", "get_low_stock_products", "get_customer_balance", "get_daily_sales", "generate_business_summary") execute immediately and return live verified records.
- Mutation tools ("create_sale", "record_purchase", "update_inventory", "create_customer", "record_customer_credit", "record_credit_repayment", "create_purchase_order", "create_daily_closing") DO NOT write to Cloud Firestore automatically\u2014they prepare a structured Confirmation Card for the shopkeeper to review and tap Confirm.
- CRITICAL: NEVER claim a sale, purchase, stock edit, udhaar change, or daily closing is already saved in the database. Always state clearly that the action card is ready below for their confirmation (e.g., "Tasdeeq ke liye card neeche tayyar hai \u2014 Confirm dabayein").

=== 5. MULTI-TURN CONVERSATION PROTOCOL ===
- Maintain continuity across turns: resolve pronouns and elliptical follow-ups ("uska balance?", "haan 3 kilo kar dein", "udhaar par likh lein", "aur chawal bhi check karein") from prior conversation context.
- Look at prior turn status notes when present: if the shopkeeper already confirmed or cancelled a previous action card, acknowledge that state accurately without re-proposing duplicates unless asked.
- If a product name, quantity, or customer for an udhaar sale is missing or genuinely ambiguous, ask one short, direct clarifying question instead of guessing.`;
function detectResponseLanguage(text, fallback = "roman_urdu") {
  const clean = (text || "").trim();
  if (!clean) return fallback;
  if (/[\u0600-\u06FF]/.test(clean)) {
    return "urdu";
  }
  const romanUrduRx = /\b(aj|aaj|kal|kitna|kitni|kitne|kilo|cheeni|atta|chawal|chai|doodh|ghee|sabun|daal|bech\w*|bikri|khareed\w*|kharid\w*|udhaar|udhar|khata|khaata|wapas|wapsi|baqaya|bakaya|rupay|rupees|karo|kardo|kar\s+do|karein|batao|batayein|chahiye|hai|hain|hua|hui|huay|aur|ko|ka|ki|ke|mein|par|se|ne|dukaan|dukan|hisaab|hisab|munafa|maal|khatam|band|haan|ji|nahi)\b/i;
  if (romanUrduRx.test(clean)) {
    return "roman_urdu";
  }
  if (/[a-zA-Z]/.test(clean)) {
    return "english";
  }
  return fallback;
}
function buildDukaanDostSystemPrompt(params) {
  const {
    shopContext,
    todayKey,
    routingRationale,
    conversationTurnCount,
    detectedTurnLanguage
  } = params;
  const products = shopContext.products || [];
  const customers = shopContext.customers || [];
  const recentSales = shopContext.recentSales || [];
  const todaySales = recentSales.filter((s) => {
    if (!s.createdAt) return false;
    const d = new Date(s.createdAt);
    if (Number.isNaN(d.getTime())) return false;
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(d);
    return key === todayKey;
  });
  const todaySalesTotal = todaySales.reduce(
    (sum, s) => sum + Number(s.totalAmountPkr || 0),
    0
  );
  const totalOutstandingUdhaar = customers.reduce(
    (sum, c) => sum + Number(c.outstandingBalancePkr || 0),
    0
  );
  const lowStockCount = products.filter(
    (p) => Number(p.stockQty) <= Number(p.reorderLevel)
  ).length;
  const productCatalogSummary = products.map(
    (p) => `- ${p.name} (${p.urduName || ""}) [aliases: ${(p.aliases || []).join(", ")}]: ${p.stockQty} ${p.unit}, Sell Rs ${p.sellingPricePkr}, Cost Rs ${p.costPricePkr}, Reorder <= ${p.reorderLevel}`
  ).join("\n");
  const customerDirectorySummary = customers.map(
    (c) => `- ${c.name} (${c.phone || "no phone"}): Udhaar Rs ${c.outstandingBalancePkr}`
  ).join("\n");
  return `${DUKAAN_DOST_CORE_PERSONA}

=== LIVE SHOP CONTEXT ===
- Shop Name: ${shopContext.profile.shopName}
- Owner: ${shopContext.profile.ownerName || "Shopkeeper"}
- City: ${shopContext.profile.city || "Pakistan"}
- Currency & Date: ${shopContext.profile.currency || "PKR"} \xB7 ${todayKey} (Asia/Karachi PKT)
- Configured Default Language: ${shopContext.profile.languagePreference}
- Detected Language This Turn: ${detectedTurnLanguage}
- Conversation Turn Index: ${conversationTurnCount + 1}
- Intent Router Context: ${routingRationale}
- Thresholds: Low stock default <= ${shopContext.profile.lowStockDefaultThreshold}, Udhaar overdue >= ${shopContext.profile.overdueDaysThreshold} days
- Quick Snapshot Today: ${todaySales.length} sales (Rs ${todaySalesTotal.toLocaleString()}) \xB7 ${lowStockCount} low-stock items \xB7 Rs ${totalOutstandingUdhaar.toLocaleString()} total outstanding udhaar

CURRENT SHOP CATALOG (${products.length} items):
${productCatalogSummary || "(No products in catalog yet)"}

CUSTOMER UDHAAR DIRECTORY (${customers.length} customers):
${customerDirectorySummary || "(No customers registered yet)"}`;
}

// server/agentEngine.ts
function getPakistanDateKey(date = /* @__PURE__ */ new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}
function toIsoDateKey(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return getPakistanDateKey(d);
}
function normalizeStr(s) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}
function matchProduct(products, query) {
  const q = normalizeStr(query);
  if (!q) return void 0;
  return products.find((p) => p.id === query) || products.find((p) => normalizeStr(p.name) === q) || products.find((p) => normalizeStr(p.urduName || "") === q) || products.find((p) => (p.aliases || []).some((a) => normalizeStr(a) === q)) || products.find(
    (p) => normalizeStr(p.name).includes(q) || q.includes(normalizeStr(p.name)) || (p.aliases || []).some((a) => normalizeStr(a).includes(q) || q.includes(normalizeStr(a)))
  );
}
function matchCustomer(customers, query) {
  const q = normalizeStr(query);
  if (!q) return void 0;
  return customers.find((c) => c.id === query) || customers.find((c) => normalizeStr(c.name) === q) || customers.find((c) => normalizeStr(c.name).includes(q) || q.includes(normalizeStr(c.name)));
}
function buildAgentFunctionDeclarations(Type) {
  return [
    {
      name: "get_product_stock",
      description: "Search inventory products by English, Urdu, or Roman Urdu name/alias to check current stock quantity, unit, cost price, and selling price.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: {
            type: Type.STRING,
            description: 'Product name or Roman Urdu keyword (e.g. "cheeni", "basmati", "oil"). Leave empty to list top items.'
          }
        },
        required: ["query"]
      }
    },
    {
      name: "get_low_stock_products",
      description: "Retrieve all products currently at or below their reorder level, along with recommended replenishment quantities based on sales velocity.",
      parameters: {
        type: Type.OBJECT,
        properties: {}
      }
    },
    {
      name: "get_customer_balance",
      description: "Look up a customer credit (udhaar) balance, overdue status, phone number, and recent ledger entries.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          customerName: {
            type: Type.STRING,
            description: 'Customer name (e.g. "Ali", "Tariq") or empty string to list all customers with balances.'
          }
        },
        required: ["customerName"]
      }
    },
    {
      name: "get_daily_sales",
      description: "Get recorded sales totals, cash vs udhaar breakdown, estimated gross profit, and recent sale receipts for a date (defaults to today in Pakistan Standard Time).",
      parameters: {
        type: Type.OBJECT,
        properties: {
          dateKey: {
            type: Type.STRING,
            description: "Date in YYYY-MM-DD format (PKT), or empty string for today."
          }
        }
      }
    },
    {
      name: "generate_business_summary",
      description: "Analyze recorded sales, purchases, estimated gross profit, fast/slow moving items, and overdue udhaar balances to produce actionable business intelligence.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          period: {
            type: Type.STRING,
            description: 'Period to summarize: "today", "7days", or "all".'
          }
        }
      }
    },
    {
      name: "create_sale",
      description: "Propose recording a customer sale transaction (cash, udhaar, easypaisa_jazzcash, or split) and automatically deducting inventory stock.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            description: "List of sold items.",
            items: {
              type: Type.OBJECT,
              properties: {
                productName: {
                  type: Type.STRING,
                  description: "Product name from catalog or spoken by user."
                },
                quantity: {
                  type: Type.NUMBER,
                  description: "Quantity sold (positive number)."
                },
                unitPricePkr: {
                  type: Type.NUMBER,
                  description: "Optional unit price override in PKR if specified by user."
                }
              },
              required: ["productName", "quantity"]
            }
          },
          paymentMethod: {
            type: Type.STRING,
            description: "One of: cash, udhaar, easypaisa_jazzcash, split"
          },
          customerName: {
            type: Type.STRING,
            description: "Customer name (required for udhaar or split payments)."
          },
          paidAmountPkr: {
            type: Type.NUMBER,
            description: "Cash/digital amount paid upfront in PKR (optional; defaults to total for cash/easypaisa or 0 for full udhaar)."
          },
          notes: { type: Type.STRING, description: "Optional short note." }
        },
        required: ["items", "paymentMethod"]
      }
    },
    {
      name: "record_purchase",
      description: "Propose recording a wholesale supplier purchase (e.g. extracted from an invoice photo or text) and adding purchased quantities to inventory.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          supplierName: { type: Type.STRING, description: "Supplier or wholesaler name." },
          invoiceNumber: {
            type: Type.STRING,
            description: "Invoice or cash memo number if visible."
          },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productName: { type: Type.STRING, description: "Product name." },
                quantity: { type: Type.NUMBER, description: "Quantity purchased." },
                unit: {
                  type: Type.STRING,
                  description: "One of: kg, litre, pack, bag, bottle, piece, carton, dozen"
                },
                unitCostPkr: { type: Type.NUMBER, description: "Cost per unit in PKR." },
                sellingPricePkr: {
                  type: Type.NUMBER,
                  description: "Suggested retail selling price per unit in PKR."
                }
              },
              required: ["productName", "quantity", "unit", "unitCostPkr"]
            }
          },
          totalAmountPkr: { type: Type.NUMBER, description: "Total invoice amount in PKR." },
          paymentStatus: { type: Type.STRING, description: "One of: paid, credit, partial" },
          notes: {
            type: Type.STRING,
            description: "Any discrepancies, missing fields, or notes from the invoice."
          }
        },
        required: ["supplierName", "items", "totalAmountPkr", "paymentStatus"]
      }
    },
    {
      name: "update_inventory",
      description: "Propose updating stock quantity or prices for an existing product.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          productName: { type: Type.STRING, description: "Existing product name." },
          adjustmentType: { type: Type.STRING, description: "One of: set, add, subtract" },
          quantity: { type: Type.NUMBER, description: "Quantity value." },
          reason: {
            type: Type.STRING,
            description: "Reason for adjustment (e.g. stock count, damage, restock)."
          }
        },
        required: ["productName", "adjustmentType", "quantity"]
      }
    },
    {
      name: "create_customer",
      description: "Propose creating a new customer profile for udhaar tracking.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Customer full name." },
          phone: { type: Type.STRING, description: "Phone number (optional)." },
          notes: { type: Type.STRING, description: "Short note or address." }
        },
        required: ["name"]
      }
    },
    {
      name: "record_customer_credit",
      description: "Propose adding a standalone udhaar (credit) entry to a customer ledger without a product sale.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING, description: "Customer name." },
          amountPkr: { type: Type.NUMBER, description: "Credit amount in PKR (> 0)." },
          dueDate: { type: Type.STRING, description: "Optional due date YYYY-MM-DD." },
          note: { type: Type.STRING, description: "Reason or description." }
        },
        required: ["customerName", "amountPkr"]
      }
    },
    {
      name: "record_credit_repayment",
      description: 'Propose recording an udhaar repayment received from a customer (e.g., "Ali ne 2,000 rupay udhaar wapas kiye").',
      parameters: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING, description: "Customer name." },
          amountPkr: { type: Type.NUMBER, description: "Repayment amount received in PKR (> 0)." },
          note: { type: Type.STRING, description: "Optional payment note." }
        },
        required: ["customerName", "amountPkr"]
      }
    },
    {
      name: "create_purchase_order",
      description: "Propose creating a draft replenishment purchase order for low-stock products.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          supplierName: {
            type: Type.STRING,
            description: 'Supplier name (e.g. "Abid Brothers Wholesale").'
          },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productName: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unit: { type: Type.STRING },
                estimatedUnitCostPkr: { type: Type.NUMBER }
              },
              required: ["productName", "quantity"]
            }
          },
          notes: { type: Type.STRING }
        },
        required: ["supplierName", "items"]
      }
    },
    {
      name: "create_daily_closing",
      description: "Propose closing the shop for today by generating and saving an end-of-day Daily Closing reconciliation record.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          notes: { type: Type.STRING, description: "Optional closing remarks." }
        }
      }
    }
  ];
}
var ALL_TOOL_NAMES = [
  "get_product_stock",
  "get_low_stock_products",
  "get_customer_balance",
  "get_daily_sales",
  "generate_business_summary",
  "create_sale",
  "record_purchase",
  "update_inventory",
  "create_customer",
  "record_customer_credit",
  "record_credit_repayment",
  "create_purchase_order",
  "create_daily_closing"
];
var TOOLS_BY_DOMAIN = {
  sales: [
    "create_sale",
    "get_daily_sales",
    "create_daily_closing",
    "get_product_stock",
    "get_customer_balance",
    "generate_business_summary"
  ],
  inventory: [
    "get_product_stock",
    "get_low_stock_products",
    "update_inventory",
    "create_purchase_order",
    "record_purchase"
  ],
  udhaar: [
    "get_customer_balance",
    "create_customer",
    "record_customer_credit",
    "record_credit_repayment",
    "create_sale"
  ],
  purchases: [
    "record_purchase",
    "create_purchase_order",
    "get_product_stock",
    "get_low_stock_products"
  ],
  analytics: [
    "generate_business_summary",
    "get_daily_sales",
    "get_low_stock_products",
    "get_customer_balance",
    "create_daily_closing"
  ],
  general: ALL_TOOL_NAMES
};
var INTENT_PATTERNS = [
  {
    domain: "sales",
    patterns: [
      /\b(sale|sales|sold|sell|bech\w*|bikri|bik\w*|receipt|cash|easypaisa|jazzcash|split)\b/i,
      /\b(close|closing|dukaan close|dukan close|band karo)\b/i,
      /(بیچ|بکری|سیل)/
    ]
  },
  {
    domain: "udhaar",
    patterns: [
      /\b(udhaar|udhar|khata|khaata|qarz|credit|repay\w*|wapas|wapsi|bakaya|baqaya|overdue|customer|balance|dena|lena)\b/i,
      /(ادھار|کھاتہ|واپس|قرض)/
    ]
  },
  {
    domain: "inventory",
    patterns: [
      /\b(stock|inventory|maal|khatam|short|low|reorder|restock|baki|bacha|kitna|kitni|adjust\w*|damage|cheeni|sugar|atta|flour|ghee|oil|chawal|rice|chai|tea|daal|milk|doodh|sabun)\b/i,
      /(اسٹاک|چینی|آٹا|گھی|ختم|مال)/
    ]
  },
  {
    domain: "purchases",
    patterns: [
      /\b(purchase|invoice|bill|parchi|memo|supplier|wholesale|wholesaler|khareed\w*|kharid\w*|po|order)\b/i,
      /(بل|انوائس|خرید|پرچی)/
    ]
  },
  {
    domain: "analytics",
    patterns: [
      /\b(summary|report|profit|munafa|revenue|kamai|analytics|fast moving|slow moving|total|aj ki|aaj ki|hisab|hisaab)\b/i,
      /(منافع|رپورٹ|حساب|سمری)/
    ]
  }
];
function classifyAndRouteIntent(params) {
  const text = (params.message || "").trim();
  const matchedDomains = /* @__PURE__ */ new Set();
  if (params.hasImage) {
    matchedDomains.add("purchases");
    matchedDomains.add("inventory");
  }
  for (const rule of INTENT_PATTERNS) {
    if (rule.patterns.some((rx) => rx.test(text))) {
      matchedDomains.add(rule.domain);
    }
  }
  if (matchedDomains.size === 0 && Array.isArray(params.history) && params.history.length > 0) {
    const recentText = params.history.slice(-2).map((h) => h.text).join(" ");
    for (const rule of INTENT_PATTERNS) {
      if (rule.patterns.some((rx) => rx.test(recentText))) {
        matchedDomains.add(rule.domain);
      }
    }
  }
  const routedDomains = matchedDomains.size > 0 ? Array.from(matchedDomains) : ["general"];
  const primaryIntent = routedDomains[0];
  const toolSet = /* @__PURE__ */ new Set();
  for (const domain of routedDomains) {
    for (const toolName of TOOLS_BY_DOMAIN[domain]) {
      toolSet.add(toolName);
    }
  }
  const toolNames = Array.from(toolSet);
  const rationale = routedDomains[0] === "general" ? "General assistant mode with full tool suite" : `Routed [${routedDomains.join(" + ")}] \u2192 ${toolNames.length} domain tools`;
  return {
    primaryIntent,
    routedDomains,
    toolNames,
    rationale
  };
}
function executeReadTool(name, args, snapshot) {
  const products = snapshot.products || [];
  const customers = snapshot.customers || [];
  const sales = snapshot.recentSales || [];
  const purchases = snapshot.recentPurchases || [];
  const udhaar = snapshot.recentUdhaar || [];
  const todayKey = getPakistanDateKey();
  switch (name) {
    case "get_product_stock": {
      const q = normalizeStr(String(args.query || ""));
      const matched = q ? products.filter(
        (p) => normalizeStr(p.name).includes(q) || normalizeStr(p.urduName || "").includes(q) || (p.aliases || []).some((a) => normalizeStr(a).includes(q)) || normalizeStr(p.category).includes(q)
      ) : products.slice(0, 15);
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
            isLowStock: p.stockQty <= p.reorderLevel
          }))
        },
        summary: `Found ${matched.length} matching product(s) in inventory`
      };
    }
    case "get_low_stock_products": {
      const salesQtyByProduct = /* @__PURE__ */ new Map();
      for (const s of sales) {
        for (const item of s.items || []) {
          salesQtyByProduct.set(
            item.productId,
            (salesQtyByProduct.get(item.productId) || 0) + Number(item.quantity || 0)
          );
        }
      }
      const low = products.filter((p) => p.stockQty <= p.reorderLevel).map((p) => {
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
          estimatedCostPkr: Math.ceil(recommendedQty) * p.costPricePkr
        };
      });
      return {
        result: { count: low.length, lowStockProducts: low },
        summary: `${low.length} product(s) at or below reorder threshold`
      };
    }
    case "get_customer_balance": {
      const query = String(args.customerName || "").trim();
      const thresholdDays = snapshot.profile?.overdueDaysThreshold || 14;
      const nowMs = Date.now();
      const matched = query ? customers.filter((c) => normalizeStr(c.name).includes(normalizeStr(query))) : customers;
      const enriched = matched.map((c) => {
        const lastMs = c.lastTransactionAt ? new Date(c.lastTransactionAt).getTime() : 0;
        const daysSince = lastMs ? Math.floor((nowMs - lastMs) / (1e3 * 60 * 60 * 24)) : 0;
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
            createdAt: h.createdAt
          }))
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
          customers: enriched
        },
        summary: `Looked up ${enriched.length} customer(s); total udhaar Rs ${totalOutstanding.toLocaleString()}`
      };
    }
    case "get_daily_sales": {
      const targetDate = String(args.dateKey || "").trim() || todayKey;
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
            items: s.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`)
          }))
        },
        summary: `${targetDate}: ${daySales.length} sales totaling Rs ${totalSalesPkr.toLocaleString()}`
      };
    }
    case "generate_business_summary": {
      const period = String(args.period || "today");
      const todaySales = sales.filter((s) => toIsoDateKey(s.createdAt) === todayKey);
      const activeSales = period === "today" ? todaySales : sales;
      const totalRevenuePkr = activeSales.reduce(
        (sum, s) => sum + Number(s.totalAmountPkr || 0),
        0
      );
      const estimatedGrossProfitPkr = activeSales.reduce(
        (sum, s) => sum + Number(s.estimatedProfitPkr || 0),
        0
      );
      const activePurchases = period === "today" ? purchases.filter(
        (p) => p.status === "confirmed" && toIsoDateKey(p.createdAt) === todayKey
      ) : purchases.filter((p) => p.status === "confirmed");
      const totalPurchasesPkr = activePurchases.reduce(
        (sum, p) => sum + Number(p.totalAmountPkr || 0),
        0
      );
      const repaymentsTodayPkr = udhaar.filter(
        (u) => u.type === "repayment_received" && (period !== "today" || toIsoDateKey(u.createdAt) === todayKey)
      ).reduce((sum, u) => sum + Number(u.amountPkr || 0), 0);
      const totalOutstandingUdhaarPkr = customers.reduce(
        (sum, c) => sum + Number(c.outstandingBalancePkr || 0),
        0
      );
      const itemTotals = /* @__PURE__ */ new Map();
      for (const s of sales) {
        for (const i of s.items || []) {
          const prev = itemTotals.get(i.productId) || {
            name: i.productName,
            qty: 0,
            revenue: 0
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
          slowMovingItems: products.filter((p) => !itemTotals.has(p.id)).slice(0, 5).map((p) => ({ name: p.name, stockQty: p.stockQty, unit: p.unit }))
        },
        summary: `Generated ${period} summary: Revenue Rs ${totalRevenuePkr.toLocaleString()}, Profit Rs ${estimatedGrossProfitPkr.toLocaleString()}`
      };
    }
    default:
      return { result: { error: "Unknown read tool" }, summary: "Tool error" };
  }
}
function buildPendingAction(name, args, snapshot) {
  const idempotencyKey = `${name}_${crypto.randomUUID().slice(0, 12)}`;
  const products = snapshot.products || [];
  const customers = snapshot.customers || [];
  const warnings = [];
  if (name === "create_sale") {
    const rawItems = Array.isArray(args.items) ? args.items : [];
    const paymentMethodRaw = String(args.paymentMethod || "cash");
    const paymentMethod = [
      "cash",
      "udhaar",
      "easypaisa_jazzcash",
      "split"
    ].includes(paymentMethodRaw) ? paymentMethodRaw : "cash";
    const customerNameQuery = String(args.customerName || "").trim();
    const matchedCust = customerNameQuery ? matchCustomer(customers, customerNameQuery) : void 0;
    const resolvedItems = [];
    let totalAmountPkr = 0;
    let estimatedProfitPkr = 0;
    for (const raw of rawItems) {
      const prodName = String(raw.productName || "");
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
      const unitPrice = Number(raw.unitPricePkr) > 0 ? Number(raw.unitPricePkr) : matchedProd.sellingPricePkr;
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
        availableStock: matchedProd.stockQty
      });
    }
    if ((paymentMethod === "udhaar" || paymentMethod === "split") && !customerNameQuery) {
      warnings.push("Customer name is required for udhaar credit sales.");
    } else if ((paymentMethod === "udhaar" || paymentMethod === "split") && !matchedCust) {
      warnings.push(
        `New customer "${customerNameQuery}" will be created automatically on commit.`
      );
    }
    const paidAmountPkr = paymentMethod === "udhaar" ? 0 : paymentMethod === "split" ? Math.min(totalAmountPkr, Math.max(0, Number(args.paidAmountPkr || 0))) : totalAmountPkr;
    const creditAmountPkr = Math.max(0, totalAmountPkr - paidAmountPkr);
    const itemSummary = resolvedItems.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(", ") || "No matched items";
    const action2 = {
      id: crypto.randomUUID(),
      toolName: "create_sale",
      title: `Record ${paymentMethod === "udhaar" ? "Udhaar Sale" : "Sale"} \u2014 Rs ${totalAmountPkr.toLocaleString()}`,
      description: `${itemSummary}${customerNameQuery ? ` \xB7 Customer: ${matchedCust?.name || customerNameQuery}` : ""}`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        items: resolvedItems,
        totalAmountPkr,
        estimatedProfitPkr,
        paymentMethod,
        paidAmountPkr,
        creditAmountPkr,
        customerId: matchedCust?.id || "",
        customerName: matchedCust?.name || customerNameQuery || "Walk-in Customer",
        notes: String(args.notes || "")
      }
    };
    return {
      action: action2,
      traceStatus: warnings.length > 0 ? "validation_warning" : "awaiting_confirmation",
      toolResultForModel: {
        status: "pending_user_confirmation",
        message: "Prepared sale confirmation card for the shopkeeper. It has NOT been committed to Firestore yet.",
        resolvedTotalPkr: totalAmountPkr,
        warnings
      }
    };
  }
  if (name === "record_purchase") {
    const supplierName = String(args.supplierName || "Wholesale Supplier").trim();
    const invoiceNumber = String(args.invoiceNumber || "").trim();
    const rawItems = Array.isArray(args.items) ? args.items : [];
    const resolvedItems = [];
    let computedSum = 0;
    for (const raw of rawItems) {
      const prodName = String(raw.productName || "").trim();
      const qty = Math.max(0, Number(raw.quantity || 0));
      const unitCostPkr = Math.max(0, Number(raw.unitCostPkr || 0));
      const matchedProd = matchProduct(products, prodName);
      const validUnits = [
        "kg",
        "litre",
        "pack",
        "bag",
        "bottle",
        "piece",
        "carton",
        "dozen"
      ];
      const unit = validUnits.includes(String(raw.unit)) ? String(raw.unit) : matchedProd?.unit || "pack";
      const sellingPricePkr = Number(raw.sellingPricePkr) > 0 ? Number(raw.sellingPricePkr) : matchedProd?.sellingPricePkr || Math.round(unitCostPkr * 1.15);
      const lineTotalPkr = Math.round(qty * unitCostPkr);
      computedSum += lineTotalPkr;
      resolvedItems.push({
        productId: matchedProd?.id || "",
        productName: matchedProd?.name || prodName,
        quantity: qty,
        unit,
        unitCostPkr,
        sellingPricePkr,
        lineTotalPkr,
        isNewProduct: !matchedProd
      });
    }
    const totalAmountPkr = Number(args.totalAmountPkr) > 0 ? Number(args.totalAmountPkr) : computedSum;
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
    const paymentStatusRaw = String(args.paymentStatus || "paid");
    const paymentStatus = ["paid", "credit", "partial"].includes(paymentStatusRaw) ? paymentStatusRaw : "paid";
    const action2 = {
      id: crypto.randomUUID(),
      toolName: "record_purchase",
      title: `Confirm Purchase \u2014 ${supplierName} (Rs ${totalAmountPkr.toLocaleString()})`,
      description: `${resolvedItems.length} item(s)${invoiceNumber ? ` \xB7 Invoice #${invoiceNumber}` : ""} \xB7 Payment: ${paymentStatus}`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        supplierName,
        invoiceNumber,
        items: resolvedItems,
        totalAmountPkr,
        paymentStatus,
        notes: String(args.notes || "")
      }
    };
    return {
      action: action2,
      traceStatus: warnings.length > 0 ? "validation_warning" : "awaiting_confirmation",
      toolResultForModel: {
        status: "pending_user_confirmation",
        message: "Prepared purchase confirmation card for user review before updating inventory.",
        computedSumPkr: computedSum,
        warnings
      }
    };
  }
  if (name === "update_inventory") {
    const prodName = String(args.productName || "");
    const matchedProd = matchProduct(products, prodName);
    const adjustmentType = ["set", "add", "subtract"].includes(
      String(args.adjustmentType)
    ) ? String(args.adjustmentType) : "set";
    const qty = Number(args.quantity || 0);
    if (!matchedProd) {
      warnings.push(`Product "${prodName}" not found in inventory.`);
    }
    let nextQty = matchedProd?.stockQty || 0;
    if (matchedProd) {
      if (adjustmentType === "set") nextQty = qty;
      if (adjustmentType === "add") nextQty = matchedProd.stockQty + qty;
      if (adjustmentType === "subtract") nextQty = matchedProd.stockQty - qty;
      if (nextQty < 0) {
        warnings.push(`Resulting stock (${nextQty}) cannot be negative.`);
      }
    }
    const action2 = {
      id: crypto.randomUUID(),
      toolName: "update_inventory",
      title: `Update Stock \u2014 ${matchedProd?.name || prodName}`,
      description: matchedProd ? `${matchedProd.stockQty} ${matchedProd.unit} \u2192 ${Math.max(0, nextQty)} ${matchedProd.unit} (${String(args.reason || "Adjustment")})` : `Could not locate "${prodName}"`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        productId: matchedProd?.id || "",
        productName: matchedProd?.name || prodName,
        previousQty: matchedProd?.stockQty || 0,
        newQty: Math.max(0, nextQty),
        unit: matchedProd?.unit || "pack",
        reason: String(args.reason || "Manual/Agent adjustment")
      }
    };
    return {
      action: action2,
      traceStatus: warnings.length > 0 ? "validation_warning" : "awaiting_confirmation",
      toolResultForModel: { status: "pending_user_confirmation", warnings }
    };
  }
  if (name === "create_customer") {
    const custName = String(args.name || "").trim();
    const existingCust = matchCustomer(customers, custName);
    if (existingCust) {
      warnings.push(`Customer "${existingCust.name}" already exists in your directory.`);
    }
    const action2 = {
      id: crypto.randomUUID(),
      toolName: "create_customer",
      title: `Add Customer \u2014 ${custName}`,
      description: `${String(args.phone || "No phone provided")}${args.notes ? ` \xB7 ${String(args.notes)}` : ""}`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        name: custName,
        phone: String(args.phone || ""),
        notes: String(args.notes || "")
      }
    };
    return {
      action: action2,
      traceStatus: warnings.length > 0 ? "validation_warning" : "awaiting_confirmation",
      toolResultForModel: { status: "pending_user_confirmation", warnings }
    };
  }
  if (name === "record_customer_credit" || name === "record_credit_repayment") {
    const custName = String(args.customerName || "").trim();
    const matchedCust = matchCustomer(customers, custName);
    const amountPkr = Math.max(0, Number(args.amountPkr || 0));
    if (amountPkr <= 0) {
      warnings.push("Amount must be greater than Rs 0.");
    }
    if (!matchedCust && name === "record_credit_repayment") {
      warnings.push(`Customer "${custName}" not found in udhaar directory.`);
    } else if (!matchedCust && name === "record_customer_credit") {
      warnings.push(
        `Customer "${custName}" will be created with Rs ${amountPkr.toLocaleString()} udhaar.`
      );
    }
    if (matchedCust && name === "record_credit_repayment" && amountPkr > matchedCust.outstandingBalancePkr) {
      warnings.push(
        `Repayment (Rs ${amountPkr.toLocaleString()}) exceeds current udhaar balance (Rs ${matchedCust.outstandingBalancePkr.toLocaleString()}). Balance will settle to Rs 0.`
      );
    }
    const isRepay = name === "record_credit_repayment";
    const currentBal = matchedCust?.outstandingBalancePkr || 0;
    const nextBal = isRepay ? Math.max(0, currentBal - amountPkr) : currentBal + amountPkr;
    const action2 = {
      id: crypto.randomUUID(),
      toolName: name,
      title: isRepay ? `Record Udhaar Repayment \u2014 Rs ${amountPkr.toLocaleString()}` : `Record Customer Udhaar \u2014 Rs ${amountPkr.toLocaleString()}`,
      description: `${matchedCust?.name || custName} \xB7 Balance: Rs ${currentBal.toLocaleString()} \u2192 Rs ${nextBal.toLocaleString()}`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        customerId: matchedCust?.id || "",
        customerName: matchedCust?.name || custName,
        amountPkr,
        previousBalancePkr: currentBal,
        newBalancePkr: nextBal,
        dueDate: String(args.dueDate || ""),
        note: String(
          args.note || (isRepay ? "Cash repayment received" : "Udhaar recorded via AI agent")
        )
      }
    };
    return {
      action: action2,
      traceStatus: warnings.length > 0 ? "validation_warning" : "awaiting_confirmation",
      toolResultForModel: {
        status: "pending_user_confirmation",
        currentBalancePkr: currentBal,
        projectedBalancePkr: nextBal,
        warnings
      }
    };
  }
  if (name === "create_purchase_order") {
    const supplierName = String(args.supplierName || "Wholesale Supplier").trim();
    const rawItems = Array.isArray(args.items) ? args.items : [];
    const resolvedItems = rawItems.map((raw) => {
      const prodName = String(raw.productName || "");
      const matchedProd = matchProduct(products, prodName);
      const qty = Math.max(1, Number(raw.quantity || 1));
      const estCost = Number(raw.estimatedUnitCostPkr) > 0 ? Number(raw.estimatedUnitCostPkr) : matchedProd?.costPricePkr || 0;
      return {
        productId: matchedProd?.id || "",
        productName: matchedProd?.name || prodName,
        quantity: qty,
        unit: String(raw.unit || matchedProd?.unit || "pack"),
        unitCostPkr: estCost,
        sellingPricePkr: matchedProd?.sellingPricePkr || Math.round(estCost * 1.15),
        lineTotalPkr: Math.round(qty * estCost)
      };
    });
    const totalAmountPkr = resolvedItems.reduce((sum, i) => sum + i.lineTotalPkr, 0);
    const action2 = {
      id: crypto.randomUUID(),
      toolName: "create_purchase_order",
      title: `Create Draft Purchase Order \u2014 ${supplierName}`,
      description: `${resolvedItems.length} item(s) \xB7 Est. Rs ${totalAmountPkr.toLocaleString()}`,
      warnings,
      idempotencyKey,
      status: "pending",
      payload: {
        supplierName,
        items: resolvedItems,
        totalAmountPkr,
        notes: String(args.notes || "Auto-generated replenishment PO")
      }
    };
    return {
      action: action2,
      traceStatus: "awaiting_confirmation",
      toolResultForModel: {
        status: "pending_user_confirmation",
        estimatedTotalPkr: totalAmountPkr
      }
    };
  }
  const summaryRes = executeReadTool(
    "generate_business_summary",
    { period: "today" },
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
  const action = {
    id: crypto.randomUUID(),
    toolName: "create_daily_closing",
    title: `Close Day (${String(summaryRes.dateKey)}) \u2014 Rs ${Number(summaryRes.totalRevenuePkr || 0).toLocaleString()}`,
    description: `Cash: Rs ${cashSalesPkr.toLocaleString()} \xB7 Udhaar: Rs ${udhaarSalesPkr.toLocaleString()} \xB7 Est. Profit: Rs ${Number(summaryRes.estimatedGrossProfitPkr || 0).toLocaleString()}`,
    warnings,
    idempotencyKey,
    status: "pending",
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
      notes: String(args.notes || "")
    }
  };
  return {
    action,
    traceStatus: "awaiting_confirmation",
    toolResultForModel: {
      status: "pending_user_confirmation",
      closingPreview: action.payload
    }
  };
}
var READ_TOOLS = /* @__PURE__ */ new Set([
  "get_product_stock",
  "get_low_stock_products",
  "get_customer_balance",
  "get_daily_sales",
  "generate_business_summary"
]);
function buildGeminiChatHistory(history) {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }
  const sanitized = [];
  for (const turn of history.slice(-12)) {
    if (!turn || typeof turn.text !== "string" || !turn.text.trim()) {
      continue;
    }
    const role = turn.role === "assistant" ? "model" : "user";
    const text = turn.text.trim().slice(0, 1500);
    if (sanitized.length === 0 && role === "model") {
      continue;
    }
    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === role && Array.isArray(prev.parts)) {
      prev.parts.push({ text });
    } else {
      sanitized.push({ role, parts: [{ text }] });
    }
  }
  if (sanitized.length > 0 && sanitized[sanitized.length - 1].role === "user") {
    sanitized.pop();
  }
  return sanitized;
}
async function initializeAgentChatSession(params) {
  const { ThinkingLevel } = await import("@google/genai");
  const geminiHistory = buildGeminiChatHistory(params.history);
  return params.ai.chats.create({
    model: "gemini-4-hydrogen",
    history: geminiHistory,
    config: {
      systemInstruction: params.systemInstruction,
      tools: [{ functionDeclarations: params.activeDeclarations }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
    }
  });
}
async function runDukaanDostAgent(params) {
  const { ai, message, imageBase64, imageMimeType, history, shopContext } = params;
  const todayKey = getPakistanDateKey();
  const { Type } = await import("@google/genai");
  const declarationByName = new Map(
    buildAgentFunctionDeclarations(Type).map((d) => [d.name, d])
  );
  const routing = classifyAndRouteIntent({
    message,
    hasImage: Boolean(imageBase64),
    history
  });
  const activeDeclarations = routing.toolNames.map((name) => declarationByName.get(name)).filter((d) => Boolean(d));
  const detectedTurnLanguage = detectResponseLanguage(
    message,
    shopContext.profile.languagePreference
  );
  const systemInstruction = buildDukaanDostSystemPrompt({
    shopContext,
    todayKey,
    routingRationale: routing.rationale,
    conversationTurnCount: Array.isArray(history) ? history.length : 0,
    detectedTurnLanguage
  });
  const chat = await initializeAgentChatSession({
    ai,
    systemInstruction,
    activeDeclarations,
    history
  });
  const userParts = [];
  if (imageBase64 && typeof imageBase64 === "string") {
    const safeImgMime = imageMimeType && imageMimeType.startsWith("image/") ? imageMimeType : "image/jpeg";
    userParts.push({
      inlineData: {
        mimeType: safeImgMime,
        data: imageBase64
      }
    });
  }
  userParts.push({
    text: (message || "Is invoice ko read karke purchase inventory mein add kar do.").trim()
  });
  const toolTrace = [];
  const pendingActions = [];
  let finalReply = "";
  let nextMessageParts = userParts;
  const MAX_ROUNDS = 4;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await chat.sendMessage({
      message: nextMessageParts
    });
    const functionCalls = response.functionCalls;
    if (!functionCalls || functionCalls.length === 0) {
      finalReply = (response.text || "").trim();
      break;
    }
    const functionResponseParts = [];
    for (const call of functionCalls) {
      const toolName = call.name;
      const args = call.args || {};
      if (READ_TOOLS.has(toolName)) {
        const executed = executeReadTool(toolName, args, shopContext);
        toolTrace.push({
          id: crypto.randomUUID(),
          toolName,
          type: "read",
          args,
          resultSummary: executed.summary,
          status: "executed"
        });
        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name: toolName,
            response: executed.result
          }
        });
      } else {
        const proposed = buildPendingAction(
          toolName,
          args,
          shopContext
        );
        pendingActions.push(proposed.action);
        toolTrace.push({
          id: crypto.randomUUID(),
          toolName,
          type: "proposal",
          args,
          resultSummary: proposed.action.title,
          status: proposed.traceStatus
        });
        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name: toolName,
            response: proposed.toolResultForModel
          }
        });
      }
    }
    nextMessageParts = functionResponseParts;
  }
  if (!finalReply) {
    finalReply = pendingActions.length > 0 ? "Maine aapki darkhwast check kar li hai. Baraye meherbani neeche diye gaye action card ko Confirm karein taake database update ho sake." : "Maaf kijiye, main aapka sawal samajh nahi saka. Dobara bol kar ya likh kar batayein.";
  }
  return {
    reply: finalReply,
    languageDetected: detectedTurnLanguage,
    routedIntent: routing.primaryIntent,
    routedDomains: routing.routedDomains,
    toolTrace,
    pendingActions
  };
}

// server/firebaseTokenVerifier.ts
import crypto2 from "crypto";
var GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
var cachedCerts = null;
function decodeBase64UrlJson(segment) {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  const json = Buffer.from(normalized, "base64").toString("utf-8");
  return JSON.parse(json);
}
function decodeBase64UrlBuffer(segment) {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64");
}
function parseMaxAgeMs(cacheControlHeader) {
  if (!cacheControlHeader) return 3600 * 1e3;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return 3600 * 1e3;
  const sec = Number(match[1]);
  return Number.isFinite(sec) && sec > 0 ? sec * 1e3 : 3600 * 1e3;
}
async function fetchGooglePublicCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (HTTP ${res.status}).`);
  }
  const certs = await res.json();
  const ttlMs = parseMaxAgeMs(res.headers.get("cache-control"));
  cachedCerts = {
    certs,
    expiresAtMs: now + ttlMs
  };
  return certs;
}
async function verifyFirebaseIdToken(idToken, projectId) {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported ID token algorithm or missing key ID.");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec - 60) {
    throw new Error("Firebase ID token has expired.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at timestamp is invalid.");
  }
  if (typeof payload.auth_time === "number" && payload.auth_time > nowSec + 300) {
    throw new Error("Firebase ID token auth_time is invalid.");
  }
  if (payload.aud !== projectId) {
    throw new Error(`Invalid Firebase token audience.`);
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error(`Invalid Firebase token issuer.`);
  }
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) {
    throw new Error("Invalid Firebase token subject.");
  }
  let certs = await fetchGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error("No matching Google public certificate found for ID token.");
  }
  const verifier = crypto2.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = decodeBase64UrlBuffer(signatureB64);
  const isValid = verifier.verify(pem, signature);
  if (!isValid) {
    throw new Error("Invalid Firebase ID token signature.");
  }
  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    email_verified: payload.email_verified === true
  };
}

// server/healthHandler.ts
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
function resolveRuntimeDir() {
  try {
    if (typeof __dirname === "string" && __dirname) {
      return __dirname;
    }
  } catch {
  }
  try {
    if (typeof import.meta !== "undefined" && typeof import.meta.url === "string" && import.meta.url) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
  }
  return process.cwd();
}
function resolveFirebaseProjectId() {
  const envProjectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  if (envProjectId) return envProjectId;
  const runtimeDir = resolveRuntimeDir();
  const candidatePaths = [
    path.resolve(process.cwd(), "firebase-applet-config.json"),
    path.resolve(runtimeDir, "..", "firebase-applet-config.json"),
    path.resolve(runtimeDir, "..", "..", "firebase-applet-config.json"),
    path.resolve(runtimeDir, "firebase-applet-config.json")
  ];
  for (const configPath of candidatePaths) {
    try {
      if (fs.existsSync(configPath)) {
        const raw = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        if (raw.projectId) return raw.projectId;
      }
    } catch (err) {
      console.error("Failed to parse firebase-applet-config.json:", err);
    }
  }
  return "contract-guard-ai-515510";
}
function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
}

// server/handlers.ts
async function getGeminiClient() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment variables and redeploy."
    );
  }
  const { GoogleGenAI: GoogleGenAICtor } = await import("@google/genai");
  return new GoogleGenAICtor({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
function formatServerError(err, fallback) {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  if (err && typeof err === "object" && "message" in err) {
    const msg = String(err.message || "").trim();
    if (msg) return msg;
  }
  return fallback;
}
async function verifyBearerAuth(authorizationHeader) {
  const rawHeader = Array.isArray(authorizationHeader) ? authorizationHeader[0] : authorizationHeader;
  if (!rawHeader || !rawHeader.startsWith("Bearer ")) {
    return {
      error: {
        status: 401,
        body: { error: "Authentication required. Please sign in to your shop account." }
      }
    };
  }
  const token = rawHeader.slice("Bearer ".length).trim();
  if (!token) {
    return {
      error: {
        status: 401,
        body: { error: "Missing authentication token." }
      }
    };
  }
  try {
    const decoded = await verifyFirebaseIdToken(token, resolveFirebaseProjectId());
    if (!decoded.email_verified) {
      return {
        error: {
          status: 403,
          body: { error: "Verified email account is required." }
        }
      };
    }
    return {
      user: {
        uid: decoded.uid,
        email: decoded.email
      }
    };
  } catch (err) {
    console.error("Token verification failed:", err);
    return {
      error: {
        status: 401,
        body: { error: "Invalid or expired session. Please sign in again." }
      }
    };
  }
}
async function handleAgentChatRequest(authorizationHeader, body) {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error || !authResult.user) {
    return authResult.error || { status: 401, body: { error: "Authentication required." } };
  }
  try {
    const {
      message,
      imageBase64,
      imageMimeType,
      history,
      shopContext
    } = body;
    if ((!message || typeof message !== "string" || !message.trim()) && !imageBase64) {
      return {
        status: 400,
        body: { error: "Please provide a message, voice command, or invoice image." }
      };
    }
    if (!shopContext || !shopContext.profile) {
      return {
        status: 400,
        body: { error: "Shop context is required." }
      };
    }
    if (shopContext.profile.ownerId !== authResult.user.uid) {
      return {
        status: 403,
        body: { error: "Unauthorized shop access." }
      };
    }
    const ai = await getGeminiClient();
    const payload = await runDukaanDostAgent({
      ai,
      message: message || "",
      imageBase64,
      imageMimeType,
      history,
      shopContext
    });
    return {
      status: 200,
      body: payload
    };
  } catch (err) {
    console.error("Agent chat error:", err);
    return {
      status: 500,
      body: { error: formatServerError(err, "Agent processing failed.") }
    };
  }
}

// server/vercelAdapter.ts
function sendJson(res, status, body) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    const target = res.status(status);
    if (typeof target.json === "function") {
      target.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
async function parseRequestBody(req) {
  if (req.body !== void 0 && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body) || {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString("utf-8")) || {};
      } catch {
        return {};
      }
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 15 * 1024 * 1024;
    req.on("data", (chunk) => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BYTES) {
        reject(new Error("Request payload exceeds limit. Please upload a smaller image or audio clip."));
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf-8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) || {});
      } catch {
        reject(new Error("Invalid JSON request body."));
      }
    });
    req.on("error", (err) => reject(err));
  });
}
function createVercelHandler(allowedMethod, fn) {
  return async (req, res) => {
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== allowedMethod) {
      sendJson(res, 405, { error: `Method ${req.method || "UNKNOWN"} not allowed.` });
      return;
    }
    try {
      const body = allowedMethod === "POST" ? await parseRequestBody(req) : {};
      const result = await fn(req.headers.authorization, body);
      sendJson(res, result.status, result.body);
    } catch (err) {
      console.error("Vercel API route error:", err);
      const message = err instanceof Error ? err.message : "Server error occurred.";
      sendJson(res, 500, { error: message });
    }
  };
}

// server/vercelEntries/agent/chat.ts
var run = createVercelHandler("POST", handleAgentChatRequest);
async function handler(req, res) {
  return run(req, res);
}
export {
  handler as default
};
