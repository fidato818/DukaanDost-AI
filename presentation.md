# DukaanDost AI — Judge Presentation & Pitch Deck

---

## Slide 1: Title Slide
* **Title:** DukaanDost AI
* **Subtitle:** The Intelligent Retail & Kiryana Operations Copilot for South Asian Markets
* **Tagline:** Empowering small shopkeepers with voice-first AI, offline-first reliability, and automated bookkeeping.

---

## Slide 2: The Problem
* **Manual Bookkeeping:** Traditional kiryana stores rely on paper notebooks ("Khata"), leading to calculation errors and lost revenue.
* **Complex Software Barriers:** Existing POS and ERP tools are overly complex, English-centric, and not tailored for local Urdu / Roman Urdu speakers.
* **Connectivity Challenges:** Unstable internet in local bazaars and markets requires robust offline-first capabilities.
* **Credit Risk (Udhaar):** Untracked customer credit leads to unrecovered debts and cash-flow crunches.

---

## Slide 3: The Solution: DukaanDost AI
* **Voice & Text AI Assistant:** Speak or type naturally in Urdu, Roman Urdu, or English.
* **Multilingual Interface:** Live language switcher with instant UI localization and RTL Urdu script support.
* **Offline-First Resilience:** IndexedDB caching and sync service ensuring uninterrupted store operations without internet.
* **Automated Workflows:** From sales recording to supplier invoice scanning and inventory stockout forecasting.

---

## Slide 4: Core Capabilities: Multilingual AI Agent
* **Intent Routing:** Automatically detects sales, inventory, udhaar, and purchasing intents.
* **Tool-Calling Architecture:** Safely executes database actions (sales receipts, customer credits, stock adjustments) with human-in-the-loop confirmation cards.
* **Accessibility (TTS / STT):** Browser speech recognition for voice commands and Web Speech API text-to-speech for verbal confirmations.

---

## Slide 5: Smart POS & Inventory Projections
* **Fast Checkout:** Record cash, udhaar, or EasyPaisa/JazzCash sales instantly.
* **30-Day Velocity Projections:** Uses sales history to predict exact stockout dates for every item.
* **Automatic PO Generation:** Proactively drafts wholesale purchase orders when items approach depletion.

---

## Slide 6: Udhaar & Customer Ledger
* **Digital Khata:** Centralized customer directory with outstanding balances and credit limits.
* **Repayments (Wapsi):** Instantly log cash repayments with automatic ledger updates.
* **WhatsApp Integration:** Send digital receipts and account summaries directly to customers via WhatsApp.

---

## Slide 7: Supplier Invoice Scanner (OCR)
* **Photo Upload:** Snap photos of wholesale supplier bills (e.g., Abid Brothers).
* **AI Extraction:** Instantly extracts line items, quantities, unit costs, and supplier names.
* **Stock & PO Sync:** Confirms purchases and updates inventory in a single tap.

---

## Slide 8: Technical Architecture & Offline Mode
* **Tech Stack:** React 19, TypeScript, Tailwind CSS, Redux Toolkit, Node.js Express, Firebase Firestore.
* **Security & Isolation:** Strict shop-level collection isolation with Firebase Auth and verified email gating.
* **IndexedDB Caching:** Caches products, sales, and pending mutations locally for seamless low-connectivity operation.

---

## Slide 9: Business Analytics & Reporting
* **Financial Reconciliation:** Real-time calculation of daily sales, cash collected, credit sales, and gross profit.
* **Visual Charts:** 7-day revenue and profit trend visualization.
* **Audit Logs:** Immutable audit trail of every agent action and transaction.

---

## Slide 10: Conclusion & Impact
* **Empowering Small Business:** Bringing enterprise-grade AI to neighborhood Kiryana stores.
* **Scalability:** Ready for deployment across Pakistan, India, and Bangladesh.
* **Thank You!** Questions & Live Demo.
