// Auto-generated standalone ESM Vercel Serverless Function — do not edit directly.


// server/handlers.ts
import {
  getApp as getAdminApp,
  getApps as getAdminApps,
  initializeApp as initializeAdminApp
} from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { GoogleGenAI as GoogleGenAI2 } from "@google/genai";

// server/agentEngine.ts
import { Type, ThinkingLevel } from "@google/genai";
var agentFunctionDeclarations = [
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
var DECLARATION_BY_NAME = new Map(
  agentFunctionDeclarations.map((d) => [d.name, d])
);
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
  general: agentFunctionDeclarations.map((d) => d.name)
};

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
function getFirebaseAdminApp() {
  if (getAdminApps().length > 0) {
    return getAdminApp();
  }
  return initializeAdminApp({ projectId: resolveFirebaseProjectId() });
}
function getGeminiClient() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment variables and redeploy."
    );
  }
  return new GoogleGenAI2({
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
    const adminApp = getFirebaseAdminApp();
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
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
        email: decoded.email || ""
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
async function handleTranscribeRequest(authorizationHeader, body) {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error) return authResult.error;
  try {
    const { audioBase64, mimeType } = body;
    if (!audioBase64 || typeof audioBase64 !== "string") {
      return { status: 400, body: { error: "Audio data is required." } };
    }
    const allowedMime = [
      "audio/webm",
      "audio/mp4",
      "audio/ogg",
      "audio/wav",
      "audio/mpeg",
      "audio/webm;codecs=opus"
    ];
    const safeMime = mimeType && allowedMime.some((m) => mimeType.startsWith(m.split(";")[0])) ? mimeType.split(";")[0] : "audio/webm";
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          { inlineData: { mimeType: safeMime, data: audioBase64 } },
          {
            text: "Transcribe this Pakistani kiryana shopkeeper voice command accurately. If spoken in Urdu or Roman Urdu, transcribe clearly in Roman Urdu (or Urdu if clearly preferred) preserving exact product names, numbers, and customer names. Output only the clean transcript text without extra commentary."
          }
        ]
      }
    });
    return {
      status: 200,
      body: { transcript: (response.text || "").trim() }
    };
  } catch (err) {
    console.error("Transcription error:", err);
    return {
      status: 500,
      body: { error: formatServerError(err, "Failed to transcribe audio.") }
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

// server/vercelEntries/agent/transcribe.ts
var run = createVercelHandler("POST", handleTranscribeRequest);
async function handler(req, res) {
  return run(req, res);
}
export {
  handler as default
};
