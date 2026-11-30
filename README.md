# DukaanDost AI

Voice-first, multimodal AI business operations agent built for Pakistani kiryana stores and neighbourhood retailers (DevFest Pakistan 2026 Buildathon — *Agents of Change*).

## Architecture

```
[Shopkeeper Mobile / Desktop PWA (React + Redux Toolkit + Vite PWA)]
        │
        ├── Firebase Auth (Google Sign-In) + Cloud Firestore (Offline IndexedDB Cache)
        │     └── Hardened Shop-Isolated Collections: /shops/{uid}/products|customers|sales|purchases|udhaarLedger|auditLogs|dailyClosings
        │
        └── Authenticated REST API (/api/agent/* with Firebase ID Token verification)
              ├── POST /api/agent/transcribe  ──► Gemini 3.5 Transcribe (Urdu / Roman Urdu / English voice)
              ├── POST /api/agent/chat        ──► Gemini 4 Hydrogen (13 Function Calling Tools + Invoice Vision)
              └── POST /api/agent/tts         ──► Gemini 3.8 Flash Lite TTS (Spoken confirmation audio)
```

## AI Agent Workflow

1. **Multimodal Input**: Shopkeeper speaks in Urdu/Roman Urdu/English, types a message, or uploads a wholesale supplier invoice photo.
2. **Tool Planning & Live Grounding**: Gemini 4 Hydrogen inspects live shop context and executes read tools (`get_product_stock`, `get_low_stock_products`, `get_customer_balance`, `get_daily_sales`, `generate_business_summary`).
3. **Validation & Confirmation**: Mutating tools (`create_sale`, `record_purchase`, `update_inventory`, `create_customer`, `record_customer_credit`, `record_credit_repayment`, `create_purchase_order`, `create_daily_closing`) validate stock levels, customer records, invoice arithmetic, and idempotency keys, rendering a **Confirmation Card**.
4. **Atomic Database Commit**: Upon shopkeeper approval, Cloud Firestore runs an atomic transaction updating inventory, sales/purchases, udhaar balances, and immutable audit logs.

## Live Demo Script (End-to-End)

1. Sign in with Google to initialize your shop with starter Pakistani kiryana inventory and sample udhaar customers.
2. **Voice / Roman Urdu Sale**: Tap **Speak** or click `"Aj 5 kilo cheeni sale hui hai, stock update karo."` → inspect `create_sale()` card → click **Confirm & Update Database** → verify stock decrement in **Inventory** and receipt in **Sales**.
3. **Udhaar Repayment**: Send `"Ali ne 2,000 rupay udhaar wapas kiye."` → confirm card → check updated balance in **Customers & Udhaar**.
4. **Multimodal Invoice Reader**: Click **Try Sample Invoice** (or upload a bill photo) → send `"Is invoice ko read karke purchase inventory mein add kar do."` → review extracted line items → confirm to restock inventory.
5. **Daily Summary & Closing**: Ask `"Mujhe aj ki total sales aur profit batao."` and run `"Aj ki dukan close karo aur daily summary banao."` → verify saved closing snapshot in **Reports & Closing**.

## Google Cloud & Firebase Services Used

- **Gemini API (`@google/genai`)**: `gemini-4-hydrogen` (function calling & invoice vision), `gemini-3.5-transcribe` (speech-to-text), `gemini-3.8-flash-lite-tts` (audio responses).
- **Firebase Authentication & Cloud Firestore**: Project `contract-guard-ai-515510`, Database `ai-studio-faca7bf1-4ff9-4e57-a344-c769173bd21c`.
- **Cloud Run**: Full-stack Express + Vite hosting.
