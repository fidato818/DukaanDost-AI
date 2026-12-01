import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  Cpu,
  Layers,
  Mic,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import type { LanguagePreference } from '../types/domain';
import { SystemFlowGraph } from './SystemFlowGraph';

type AgentKey = 'sales' | 'inventory' | 'udhaar' | 'ocr';

interface ShowcaseImageProps {
  src: string;
  alt: string;
  className?: string;
}

const ShowcaseImage: React.FC<ShowcaseImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-emerald-950 via-[#151820] to-amber-950/60 text-emerald-300/80 ${className}`}
      >
        <Sparkles className="h-8 w-8" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface AgentSpec {
  id: AgentKey;
  name: string;
  role: string;
  status: string;
  metric: string;
  prompt: string;
  classifiedDomain: string;
  tools: string[];
  handoff: string;
  outcome: string;
}

interface LocalizedShowcaseCopy {
  agentsEyebrow: string;
  agentsHeadingPrefix: string;
  agentsHeadingItalic: string;
  agentsSubhead: string;
  telemetryTitle: string;
  agents: AgentSpec[];
  featuresEyebrow: string;
  featuresHeading: string;
  featuresSubhead: string;
  featureCards: Array<{
    label: string;
    title: string;
    body: string;
    image: string;
    alt: string;
  }>;
  insightsEyebrow: string;
  insightsHeading: string;
  insights: Array<{
    badge: string;
    title: string;
    detail: string;
  }>;
  useCasesEyebrow: string;
  useCasesHeading: string;
  useCases: Array<{
    scenario: string;
    problem: string;
    solution: string;
  }>;
  diffEyebrow: string;
  diffHeading: string;
  diffRows: Array<{
    dimension: string;
    traditional: string;
    dukaandost: string;
  }>;
  impactEyebrow: string;
  impactHeading: string;
  impactCards: Array<{
    stat: string;
    label: string;
    detail: string;
  }>;
  ctaButton: string;
}

const SHOWCASE_COPY: Record<LanguagePreference, LocalizedShowcaseCopy> = {
  english: {
    agentsEyebrow: 'Autonomous Multi-Agent Architecture',
    agentsHeadingPrefix: 'Meet your specialized',
    agentsHeadingItalic: 'AI retail agents',
    agentsSubhead:
      'Every voice note, photo, or command passes through an Intent Router that coordinates specialized agents across Inventory, POS Sales, and Udhaar Khata.',
    telemetryTitle: 'AGENT SWARM WORKFLOW TRACE',
    agents: [
      {
        id: 'sales',
        name: 'Sales & POS Agent',
        role: 'Parses mixed Urdu/English counter requests, resolves local aliases, and computes PKR margins.',
        status: 'Voice & Text Ready',
        metric: '13 verified tools',
        prompt: '"Aj 5 kilo cheeni aur 2 oil bottle cash par sale hui, stock update karo"',
        classifiedDomain: 'Sales POS + Inventory Sync',
        tools: ['get_product_stock()', 'create_sale()', 'update_inventory()'],
        handoff: 'Notifies Inventory Agent to decrement 5 kg Sugar & 2 L Oil and emits Web Speech TTS receipt.',
        outcome: 'PKR 1,920 cash sale staged · +Rs 280 gross margin · Confirmed in 1 tap',
      },
      {
        id: 'inventory',
        name: 'Stock & Velocity Agent',
        role: 'Analyzes 30-day sales history to forecast zero-stock dates and draft wholesale replenishment POs.',
        status: '30-Day Forecast',
        metric: 'Auto PO Drafting',
        prompt: '"Analyze 30-day sales velocity and draft POs for items under 5 days runway"',
        classifiedDomain: 'Inventory Projection + Procurement',
        tools: ['get_low_stock_products()', 'create_purchase_order()'],
        handoff: 'Reads 30-day demand curve from Sales POS AI and pushes pending PO alert via Push Notifications.',
        outcome: 'Draft PO #PO-209 prepared for Tapal Danedar & Sugar · Ready for approval',
      },
      {
        id: 'udhaar',
        name: 'Udhaar Khata Agent',
        role: 'Reconciles customer credit, partial repayments, overdue thresholds, and WhatsApp reminders.',
        status: 'Ledger Reconciled',
        metric: 'Zero Discrepancy',
        prompt: '"Ali Raza ne 2,000 rupay udhaar wapas kiye, khata update karo"',
        classifiedDomain: 'Customer Credit & Khata Ledger',
        tools: ['get_customer_balance()', 'record_credit_repayment()'],
        handoff: 'Links repayment receipt to Customer Khata and refreshes overdue threshold flags.',
        outcome: 'Credited Rs 2,000 · Remaining balance Rs 1,250 · WhatsApp slip ready',
      },
      {
        id: 'ocr',
        name: 'Invoice Vision OCR Agent',
        role: 'Reads handwritten or printed wholesale distributor bills and updates catalog unit costs.',
        status: 'Multimodal Vision',
        metric: 'Sub-second Parse',
        prompt: 'Uploaded Photo: Wholesale Distributor Invoice (#INV-882 · 4 line items)',
        classifiedDomain: 'Multimodal Vision + Supplier Purchase',
        tools: ['get_product_stock()', 'record_purchase()', 'update_inventory()'],
        handoff: 'Extracts quantities and costPricePkr, flags price changes, and stages stock restock.',
        outcome: 'Rs 28,450 wholesale bill parsed · 4 SKUs staged with updated PKR margins',
      },
    ],
    featuresEyebrow: 'AI-Powered Features & Intelligent Automation',
    featuresHeading: 'Built to work at counter speed — even when internet drops',
    featuresSubhead:
      'Multimodal Gemini intelligence meets offline-first IndexedDB caching and bilingual Urdu/English voice feedback.',
    featureCards: [
      {
        label: 'Voice + TTS Feedback',
        title: 'Speak in Roman Urdu, listen in Urdu or English',
        body: 'Hands busy packing groceries? Speak naturally at the counter and hear instant Web Speech API verbal confirmation before saving.',
        image: '/src/assets/images/ai_voice_retail_counter_1796124084540.jpg',
        alt: 'Pakistani kiryana counter using voice-first tablet assistant',
      },
      {
        label: 'Invoice Vision OCR',
        title: 'Turn paper parchi and supplier bills into live stock',
        body: 'Snap handwritten or printed distributor memos. The Vision agent extracts SKU quantities, cost rates, and totals in PKR.',
        image: '/src/assets/images/ai_vision_invoice_scan_1796124085220.jpg',
        alt: 'Optical invoice scanning over wholesale distributor memo',
      },
      {
        label: 'Autonomous Command Hub',
        title: '30-day stockout forecasting & automated PO drafts',
        body: 'Instead of discovering empty shelves when a customer asks, the Inventory AI calculates daily run-rate and prepares purchase orders ahead of time.',
        image: '/src/assets/images/hero_ai_command_preview_1796124084018.jpg',
        alt: 'AI command dashboard showing live analytics and stock projections',
      },
    ],
    insightsEyebrow: 'Smart Insights & Proactive Decisions',
    insightsHeading: 'Decisions surfaced before you ask',
    insights: [
      {
        badge: 'Stockout Prediction',
        title: 'Tapal Danedar reaches 0 units in 2.4 days',
        detail: 'Based on 30-day sales velocity (2.5 packs/day), Inventory AI drafted a 24-pack PO for your 1-tap approval.',
      },
      {
        badge: 'Push & Overdue Alerts',
        title: 'Automated Push Notifications for overdue khata',
        detail: 'Shopkeepers receive browser & workspace push alerts when balances exceed custom day thresholds or stock dips low.',
      },
      {
        badge: 'Offline IndexedDB Sync',
        title: 'Zero lost sales during bazaar load-shedding',
        detail: 'Every sale, inventory update, and pending AI mutation queues locally in IndexedDB and syncs cleanly to Firestore once online.',
      },
    ],
    useCasesEyebrow: 'Real-World Use Cases',
    useCasesHeading: 'Designed for the real pace of Pakistani mohalla retail',
    useCases: [
      {
        scenario: 'Morning Rush Counter Sales',
        problem: 'Customers queue up for sugar, atta, and cooking oil while manual typing slows down billing.',
        solution: 'Shopkeeper speaks a single Roman Urdu sentence; Sales & Inventory AI stages the bill and stock deduction in under 2 seconds.',
      },
      {
        scenario: 'Wholesale Truck Delivery',
        problem: 'Handwritten distributor invoices have 15+ items with shifting wholesale rates.',
        solution: 'Snap one photo; Invoice Vision OCR parses every line item and updates costPricePkr & margins automatically.',
      },
      {
        scenario: 'Nightly Udhaar & Cash Closing',
        problem: 'Paper khata registers take 40+ minutes to reconcile and often miss partial wapsi payments.',
        solution: '1-tap Daily Closing reconciles PKT cash, EasyPaisa/JazzCash, udhaar balance, and gross profit with WhatsApp export.',
      },
    ],
    diffEyebrow: 'Why DukaanDost AI Is Different',
    diffHeading: 'Not a generic spreadsheet or Western POS template',
    diffRows: [
      {
        dimension: 'Input & Language',
        traditional: 'English-only barcode forms & nested menus',
        dukaandost: 'Voice-first Urdu, Roman Urdu & English + Camera OCR',
      },
      {
        dimension: 'Data Safety',
        traditional: 'Blind writes or manual spreadsheet formulas',
        dukaandost: 'Human-in-the-loop confirmation cards + atomic Firestore writes',
      },
      {
        dimension: 'Connectivity',
        traditional: 'Fails or loses carts when 4G drops in bazaar',
        dukaandost: 'IndexedDB offline sync queue + PWA installability',
      },
      {
        dimension: 'Intelligence',
        traditional: 'Passive reports after stock is already finished',
        dukaandost: '30-day velocity projection, auto PO drafts & Push Alerts',
      },
    ],
    impactEyebrow: 'Impact & Key Benefits',
    impactHeading: 'Measurable operational relief for neighborhood retailers',
    impactCards: [
      {
        stat: '< 2 sec',
        label: 'Voice-to-ledger staging',
        detail: 'Record multi-item cash or udhaar sales without touching a keyboard.',
      },
      {
        stat: '100%',
        label: 'Offline counter resilience',
        detail: 'IndexedDB caching preserves store state and queues pending AI commits.',
      },
      {
        stat: '30-Day',
        label: 'Predictive stock runway',
        detail: 'Prevent lost sales on fast-moving staples like atta, sugar, and tea.',
      },
    ],
    ctaButton: 'Launch Live Shop Workspace',
  },

  roman_urdu: {
    agentsEyebrow: 'Khudmukhtar Multi-Agent Architecture',
    agentsHeadingPrefix: 'Apne makhsus',
    agentsHeadingItalic: 'AI retail agents se milein',
    agentsSubhead:
      'Har voice message, tasveer ya command Intent Router se guzar kar Inventory, Sales POS aur Udhaar Khata agents ke darmiyan khud taqseem hoti hai.',
    telemetryTitle: 'AGENT SWARM WORKFLOW TRACE',
    agents: [
      {
        id: 'sales',
        name: 'Sales aur POS Agent',
        role: 'Urdu aur English bol chal samajh kar cheeni, atta, chawal pehchanta aur PKR munafa nikalta hai.',
        status: 'Voice & Text Tayyar',
        metric: '13 verified tools',
        prompt: '"Aj 5 kilo cheeni aur 2 oil bottle cash par sale hui, stock update karo"',
        classifiedDomain: 'Sales POS + Stock Sync',
        tools: ['get_product_stock()', 'create_sale()', 'update_inventory()'],
        handoff: 'Inventory Agent ko 5 kg Cheeni aur 2 L Oil kam karne ka paigham aur Web Speech TTS tasdeeq.',
        outcome: 'Rs 1,920 cash bikri tayyar · +Rs 280 munafa · 1-tap mein Confirm',
      },
      {
        id: 'inventory',
        name: 'Stock aur Velocity Agent',
        role: 'Pichle 30 din ki bikri dekh kar andaza lagata hai stock kab khatam hoga aur PO draft banata hai.',
        status: '30-Din Forecast',
        metric: 'Auto PO Drafting',
        prompt: '"Pichle 30 din ki bikri check karo aur kam stock ka purchase order banao"',
        classifiedDomain: 'Inventory Projection + Khareedari',
        tools: ['get_low_stock_products()', 'create_purchase_order()'],
        handoff: 'Sales POS AI se 30 din ka data le kar Push Notification ke zariye PO alert bhejta hai.',
        outcome: 'Tapal Danedar aur Cheeni ka Draft PO #PO-209 manzoori ke liye tayyar',
      },
      {
        id: 'udhaar',
        name: 'Udhaar Khata Agent',
        role: 'Gahakon ka udhaar, adha wapas aur waqt se zyada baqaya par WhatsApp yaad-dihani sambhalta hai.',
        status: 'Khata Barabar',
        metric: 'Zero Ghalati',
        prompt: '"Ali Raza ne 2,000 rupay udhaar wapas kiye, khata update karo"',
        classifiedDomain: 'Gahak Udhaar aur Khata Ledger',
        tools: ['get_customer_balance()', 'record_credit_repayment()'],
        handoff: 'Wapsi ki raseed Khata mein darj karta hai aur overdue alert refresh karta hai.',
        outcome: 'Rs 2,000 jama · Baqaya Rs 1,250 · WhatsApp par raseed bhejne ke liye tayyar',
      },
      {
        id: 'ocr',
        name: 'Invoice Vision OCR Agent',
        role: 'Hath se likhay ya printed wholesale distributor bill parh kar khareedari rate aur stock update karta hai.',
        status: 'Multimodal Vision',
        metric: 'Fori Bill Parse',
        prompt: 'Upload Photo: Wholesale Distributor Bill (#INV-882 · 4 items)',
        classifiedDomain: 'Bill Tasveer + Supplier Khareedari',
        tools: ['get_product_stock()', 'record_purchase()', 'update_inventory()'],
        handoff: 'Miqdaar aur costPricePkr nikal kar munafa update aur stock entry tayyar karta hai.',
        outcome: 'Rs 28,450 ka wholesale bill read · 4 items PKR rates ke sath tayyar',
      },
    ],
    featuresEyebrow: 'AI Features aur Intelligent Automation',
    featuresHeading: 'Counter ki tez raftaar ke liye — kam internet par bhi mukammal',
    featuresSubhead:
      'Multimodal Gemini zahanat ke sath IndexedDB offline cache aur Urdu/English bol kar tasdeeq.',
    featureCards: [
      {
        label: 'Voice + Bol Kar Jawab',
        title: 'Roman Urdu mein bolein, Urdu ya English mein sunein',
        body: 'Saman pack karte waqt hath masroof hain? Bol kar bikri darj karein aur save karne se pehle Web Speech se tasdeeq sunein.',
        image: '/src/assets/images/ai_voice_retail_counter_1796124084540.jpg',
        alt: 'Pakistani kiryana counter par voice tablet assistant',
      },
      {
        label: 'Bill Photo OCR',
        title: 'Kaghaz ki parchi aur distributor bill seedha stock mein',
        body: 'Hath se likhay ya printed bill ki tasveer lein — Vision agent har item, miqdaar aur wholesale rate khud nikal leta hai.',
        image: '/src/assets/images/ai_vision_invoice_scan_1796124085220.jpg',
        alt: 'Wholesale invoice scanning aur khata',
      },
      {
        label: 'Autonomous Command Hub',
        title: '30-din stockout andaza aur khudkar Purchase Order',
        body: 'Gahak ke samne maal khatam hone ka intezar na karein — Inventory AI rozana bikri dekh kar pehle se PO tayyar rakhta hai.',
        image: '/src/assets/images/hero_ai_command_preview_1796124084018.jpg',
        alt: 'AI command dashboard aur stock projection',
      },
    ],
    insightsEyebrow: 'Smart Insights aur Faislay',
    insightsHeading: 'Poochne se pehle zaroori mashwara hazir',
    insights: [
      {
        badge: 'Stock Khatam Hone Ka Andaza',
        title: 'Tapal Danedar 2.4 din mein zero ho sakta hai',
        detail: '30 din ki raftaar dekh kar Inventory AI ne 24 packs ka PO draft aapki manzoori ke liye bana diya hai.',
      },
      {
        badge: 'Push aur Overdue Alerts',
        title: 'Kam stock aur purane udhaar par fori Push Alert',
        detail: 'Jaise hi stock kam ho ya kisi gahak ka udhaar muqarara dinon se guzre, foran screen aur browser notification milta hai.',
      },
      {
        badge: 'Offline IndexedDB Sync',
        title: 'Bazaar mein signal kam hon tab bhi bikri na ruke',
        detail: 'Har raseed aur stock update IndexedDB mein mehfooz rehta hai aur internet aate hi Firestore mein sync ho jata hai.',
      },
    ],
    useCasesEyebrow: 'Asli Dukan Istemaal',
    useCasesHeading: 'Pakistani mohallay ki dukan ke rozana halaat ke mutabiq',
    useCases: [
      {
        scenario: 'Subah Aur Shaam Ka Rash',
        problem: 'Cheeni, atta aur ghee lene walon ki line lagi hoti hai aur typing mein waqt lagta hai.',
        solution: 'Dukandar ek jumla Roman Urdu mein bolta hai; Sales aur Inventory AI 2 second mein raseed tayyar kar dete hain.',
      },
      {
        scenario: 'Wholesale Gari Ka Maal Aana',
        problem: 'Distributor ke kaghaz par 15+ items aur roz badalte rates likhay hote hain.',
        solution: 'Sirf ek photo lein; Invoice Vision OCR har item aur naya munafa khud update karta hai.',
      },
      {
        scenario: 'Raat Ko Dukan Close Karna',
        problem: 'Kaghaz ke khate mein cash aur udhaar milane mein 40 minute zaya hote hain.',
        solution: 'Ek tap par Daily Closing naqad, EasyPaisa/JazzCash, udhaar aur munafa dikha kar WhatsApp report banati hai.',
      },
    ],
    diffEyebrow: 'DukaanDost AI Kyun Mukhtalif Hai',
    diffHeading: 'Koi aam spreadsheet ya mushkil angrezi POS nahi',
    diffRows: [
      {
        dimension: 'Zuban aur Tareeqa',
        traditional: 'Sirf English typing aur mushkil menus',
        dukaandost: 'Urdu, Roman Urdu aur English mein bol kar kaam + Camera OCR',
      },
      {
        dimension: 'Hisaab Ki Hifazat',
        traditional: 'Bina puche ghalat entry ya formula toot jana',
        dukaandost: 'Har tabdeeli se pehle Confirm Card + mehfooz Firestore batch',
      },
      {
        dimension: 'Internet Ka Masla',
        traditional: 'Signal tootne par app ruk jati hai',
        dukaandost: 'IndexedDB offline cache + mobile par PWA install',
      },
      {
        dimension: 'Zahanat',
        traditional: 'Maal khatam hone ke baad sirf purani report',
        dukaandost: '30-din stock forecast, auto PO drafts aur Push Alerts',
      },
    ],
    impactEyebrow: 'Asar aur Fawaid',
    impactHeading: 'Har roz waqt, munafa aur hisaab ki mukammal aasani',
    impactCards: [
      {
        stat: '< 2 sec',
        label: 'Aawaz se raseed tayyar',
        detail: 'Bina keyboard chhooay cash ya udhaar bikri darj karein.',
      },
      {
        stat: '100%',
        label: 'Offline counter bharosa',
        detail: 'IndexedDB cache kam signal mein bhi hisaab zaya nahi hone deta.',
      },
      {
        stat: '30-Din',
        label: 'Stockout se pehle khabar',
        detail: 'Atta, cheeni aur chai jaisi zaroori cheezein kabhi khatam na hon.',
      },
    ],
    ctaButton: 'Apni Dukan Workspace Kholein',
  },

  urdu: {
    agentsEyebrow: 'خودمختار ملٹی ایجنٹ آرکیٹیکچر',
    agentsHeadingPrefix: 'اپنے خصوصی',
    agentsHeadingItalic: 'AI ریٹیل ایجنٹس سے ملیں',
    agentsSubhead:
      'آپ کی ہر آواز، تصویر یا حکم انٹینٹ راؤٹر سے گزر کر انوینٹری، سیلز پی او ایس اور ادھار کھاتہ ایجنٹس کے درمیان خودکار تقسیم ہوتا ہے۔',
    telemetryTitle: 'ایجنٹ سوارم ورک فلو ٹریس',
    agents: [
      {
        id: 'sales',
        name: 'سیلز اور پی او ایس ایجنٹ',
        role: 'اردو اور انگریزی الفاظ سمجھ کر چینی، آٹا، چاول پہچانتا اور PKR منافع نکالتا ہے۔',
        status: 'آواز اور ٹیکسٹ تیار',
        metric: '13 تصدیق شدہ ٹولز',
        prompt: '"آج 5 کلو چینی اور 2 آئل بوتل کیش پر فروخت ہوئیں، اسٹاک اپ ڈیٹ کریں"',
        classifiedDomain: 'فروخت پی او ایس + اسٹاک مطابقت',
        tools: ['get_product_stock()', 'create_sale()', 'update_inventory()'],
        handoff: 'انوینٹری ایجنٹ کو 5 کلو چینی اور 2 لیٹر آئل کم کرنے کی ہدایت اور ویب اسپیچ تصدیق۔',
        outcome: 'Rs 1,920 کیش فروخت تیار · +Rs 280 منافع · ایک کلک میں محفوظ',
      },
      {
        id: 'inventory',
        name: 'اسٹاک اور ویلاسٹی ایجنٹ',
        role: 'گزشتہ 30 دن کی فروخت سے اندازہ لگاتا ہے کہ کون سا مال کب ختم ہوگا اور آرڈر تیار کرتا ہے۔',
        status: '30 دن کی پیش گوئی',
        metric: 'خودکار PO تیاری',
        prompt: '"30 دن کی فروخت جانچیں اور کم اسٹاک کا پرچیز آرڈر تیار کریں"',
        classifiedDomain: 'اسٹاک پیش گوئی + خریداری',
        tools: ['get_low_stock_products()', 'create_purchase_order()'],
        handoff: 'سیلز ایجنٹ سے 30 دن کی رفتار لے کر پش نوٹیفکیشن الرٹ بھیجتا ہے۔',
        outcome: 'ٹپال دانے دار اور چینی کا ڈرافٹ PO #PO-209 منظوری کے لیے تیار',
      },
      {
        id: 'udhaar',
        name: 'ادھار کھاتہ ایجنٹ',
        role: 'گاہکوں کا ادھار، جزوی واپسی اور مقررہ دنوں سے زائد بقایا پر واٹس ایپ یاددہانی سنبھالتا ہے۔',
        status: 'کھاتہ برابر',
        metric: 'صفر غلطی',
        prompt: '"علی رضا نے 2,000 روپے ادھار واپس کیے، کھاتہ اپ ڈیٹ کریں"',
        classifiedDomain: 'گاہک ادھار اور کھاتہ لیجر',
        tools: ['get_customer_balance()', 'record_credit_repayment()'],
        handoff: 'واپسی کی رسید کھاتے میں درج کرتا ہے اور بقایا الرٹ تازہ کرتا ہے۔',
        outcome: 'Rs 2,000 جمع · بقایا Rs 1,250 · واٹس ایپ رسید بھیجنے کے لیے تیار',
      },
      {
        id: 'ocr',
        name: 'انوائس وژن OCR ایجنٹ',
        role: 'ہاتھ سے لکھے یا پرنٹڈ ہول سیل سپلائر بل پڑھ کر قیمت خرید اور اسٹاک اپ ڈیٹ کرتا ہے۔',
        status: 'ملٹی موڈل وژن',
        metric: 'فوری بل ریڈنگ',
        prompt: 'تصویر اپ لوڈ: ہول سیل ڈسٹری بیوٹر بل (#INV-882 · 4 آئٹمز)',
        classifiedDomain: 'بل اسکین + سپلائر خریداری',
        tools: ['get_product_stock()', 'record_purchase()', 'update_inventory()'],
        handoff: 'مقدار اور قیمت خرید نکال کر منافع اور اسٹاک اندراج تیار کرتا ہے۔',
        outcome: 'Rs 28,450 کا ہول سیل بل اسکین · 4 آئٹمز PKR ریٹس کے ساتھ تیار',
      },
    ],
    featuresEyebrow: 'AI خصوصیات اور ذہین آٹومیشن',
    featuresHeading: 'کاؤنٹر کی تیز رفتار کے لیے — کم انٹرنیٹ پر بھی مکمل قابلِ اعتماد',
    featuresSubhead:
      'جیمنائی ذہانت کے ساتھ آف لائن IndexedDB کیشے اور اردو یا انگریزی میں بول کر تصدیق۔',
    featureCards: [
      {
        label: 'آواز + صوتی جواب',
        title: 'اردو یا رومن اردو میں بولیں اور جواب سنیں',
        body: 'سامان پیک کرتے ہوئے ہاتھ مصروف ہیں؟ بول کر فروخت درج کریں اور محفوظ کرنے سے پہلے صوتی تصدیق سنیں۔',
        image: '/src/assets/images/ai_voice_retail_counter_1796124084540.jpg',
        alt: 'پاکستانی کریانہ کاؤنٹر پر وائس ٹیبلیٹ اسسٹنٹ',
      },
      {
        label: 'بل فوٹو OCR',
        title: 'کاغذ کی پرچی اور سپلائر بل براہِ راست اسٹاک میں',
        body: 'ہاتھ سے لکھے یا پرنٹڈ بل کی تصویر لیں — وژن ایجنٹ ہر آئٹم، مقدار اور ہول سیل ریٹ خود نکال لیتا ہے۔',
        image: '/src/assets/images/ai_vision_invoice_scan_1796124085220.jpg',
        alt: 'ہول سیل انوائس اسکیننگ اور کھاتہ',
      },
      {
        label: 'خودمختار کمانڈ ہب',
        title: '30 دن کی پیش گوئی اور خودکار پرچیز آرڈرز',
        body: 'گاہک کے سامنے مال ختم ہونے کا انتظار نہ کریں — انوینٹری ایجنٹ روزانہ رفتار دیکھ کر پہلے ہی آرڈر تیار رکھتا ہے۔',
        image: '/src/assets/images/hero_ai_command_preview_1796124084018.jpg',
        alt: 'AI کمانڈ ڈیش بورڈ اور اسٹاک پیش گوئی',
      },
    ],
    insightsEyebrow: 'ذہین مشورے اور خودکار فیصلے',
    insightsHeading: 'پوچھنے سے پہلے اہم کاروباری مشورہ حاضر',
    insights: [
      {
        badge: 'اسٹاک ختم ہونے کی پیش گوئی',
        title: 'ٹپال دانے دار 2.4 دن میں ختم ہو سکتا ہے',
        detail: '30 دن کی فروخت کی بنیاد پر انوینٹری AI نے 24 پیک کا پرچیز آرڈر آپ کی منظوری کے لیے تیار کر دیا ہے۔',
      },
      {
        badge: 'پش اور ادھار الرٹس',
        title: 'کم اسٹاک اور پرانے ادھار پر فوری پش نوٹیفکیشن',
        detail: 'جیسے ہی اسٹاک کم ہو یا کسی گاہک کا ادھار مقررہ دنوں سے بڑھے، فوری براؤزر اور ڈیش بورڈ الرٹ ملتا ہے۔',
      },
      {
        badge: 'آف لائن IndexedDB سنک',
        title: 'بازار میں سگنل کم ہوں تب بھی فروخت نہ رکے',
        detail: 'ہر رسید اور اسٹاک اپ ڈیٹ IndexedDB میں محفوظ رہتا ہے اور انٹرنیٹ آتے ہی کلاؤڈ فائر اسٹور میں سنک ہو جاتا ہے۔',
      },
    ],
    useCasesEyebrow: 'حقیقی دکان کے استعمالات',
    useCasesHeading: 'پاکستانی محلے کی دکان کے روزمرہ ماحول کے مطابق',
    useCases: [
      {
        scenario: 'صبح اور شام کا رش',
        problem: 'چینی، آٹا اور گھی لینے والوں کی قطار لگی ہو تو ٹائپنگ میں وقت ضائع ہوتا ہے۔',
        solution: 'دکاندار ایک جملہ اردو یا رومن اردو میں بولتا ہے؛ سیلز اور انوینٹری ایجنٹ 2 سیکنڈ میں رسید تیار کر دیتے ہیں۔',
      },
      {
        scenario: 'ہول سیل گاڑی کا مال آنا',
        problem: 'ڈسٹری بیوٹر کے بل پر 15 سے زائد اشیاء اور بدلتے ریٹس لکھے ہوتے ہیں۔',
        solution: 'صرف ایک تصویر کھینچیں؛ انوائس وژن OCR ہر آئٹم اور نیا منافع خود اپ ڈیٹ کر دیتا ہے۔',
      },
      {
        scenario: 'رات کو دکان بند کرنا',
        problem: 'کاغذی کھاتے میں کیش اور ادھار ملانے میں 40 منٹ لگ جاتے ہیں۔',
        solution: 'ایک کلک میں ڈیلی کلوزنگ نقد، ایزی پیسہ/جاز کیش، ادھار اور منافع دکھا کر واٹس ایپ رپورٹ بناتی ہے۔',
      },
    ],
    diffEyebrow: 'دکان دوست AI کیوں منفرد ہے',
    diffHeading: 'کوئی عام ایکسل شیٹ یا پیچیدہ انگریزی سافٹ ویئر نہیں',
    diffRows: [
      {
        dimension: 'زبان اور طریقہ',
        traditional: 'صرف انگریزی ٹائپنگ اور مشکل مینیو',
        dukaandost: 'اردو، رومن اردو اور انگریزی میں بول کر کام + کیمرہ OCR',
      },
      {
        dimension: 'حساب کی حفاظت',
        traditional: 'بغیر تصدیق غلط اندراج یا فارمولا خراب ہونا',
        dukaandost: 'ہر تبدیلی سے پہلے تصدیقی کارڈ + محفوظ فائر اسٹور بیچ',
      },
      {
        dimension: 'انٹرنیٹ کا مسئلہ',
        traditional: 'سگنل ٹوٹنے پر ایپ رک جاتی ہے',
        dukaandost: 'IndexedDB آف لائن کیشے + موبائل پر PWA انسٹالیشن',
      },
      {
        dimension: 'ذہانت',
        traditional: 'مال ختم ہونے کے بعد صرف پرانی رپورٹ',
        dukaandost: '30 دن کی پیش گوئی، خودکار PO ڈرافٹس اور پش الرٹس',
      },
    ],
    impactEyebrow: 'اثرات اور اہم فوائد',
    impactHeading: 'ہر روز وقت، منافع اور حساب کتاب میں مکمل سہولت',
    impactCards: [
      {
        stat: '< 2 sec',
        label: 'آواز سے رسید تیار',
        detail: 'بغیر کی بورڈ چھوئے کیش یا ادھار فروخت درج کریں۔',
      },
      {
        stat: '100%',
        label: 'آف لائن کاؤنٹر اعتماد',
        detail: 'IndexedDB کیشے کم سگنل میں بھی حساب ضائع نہیں ہونے دیتا۔',
      },
      {
        stat: '30-Day',
        label: 'اسٹاک ختم ہونے سے پہلے اطلاع',
        detail: 'آٹا، چینی اور چائے جیسی ضروری اشیاء کبھی ختم نہ ہوں۔',
      },
    ],
    ctaButton: 'اپنی دکان کا ورک اسپیس کھولیں',
  },
};

export interface AgentShowcaseSectionProps {
  lang: LanguagePreference;
  dir: 'ltr' | 'rtl';
  onStartClick: () => void;
}

export const AgentShowcaseSection: React.FC<AgentShowcaseSectionProps> = ({
  lang,
  dir,
  onStartClick,
}) => {
  const copy = SHOWCASE_COPY[lang];
  const [activeAgentId, setActiveAgentId] = useState<AgentKey>('sales');
  const activeAgent = copy.agents.find((a) => a.id === activeAgentId) || copy.agents[0];

  const getAgentIcon = (id: AgentKey) => {
    switch (id) {
      case 'sales':
        return <Mic className="h-5 w-5 text-emerald-400" />;
      case 'inventory':
        return <TrendingUp className="h-5 w-5 text-amber-400" />;
      case 'udhaar':
        return <ShieldCheck className="h-5 w-5 text-sky-400" />;
      case 'ocr':
        return <Camera className="h-5 w-5 text-emerald-300" />;
    }
  };

  return (
    <div dir={dir}>
      {/* DARK FUTURISTIC BAND: Meet Your AI Agents + Live Swarm Telemetry + Interactive System Flow */}
      <section
        id="ai-agents-dashboard"
        className="relative bg-[#0d0e11] text-[#f5f5f6] py-20 sm:py-24 overflow-hidden border-y border-white/10"
      >
        {/* Subtle Animated Neural SVG Grid & Gradient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
        >
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="neuralGrid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="rgba(16,185,129,0.12)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#neuralGrid)" />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-emerald-500/12 blur-[120px] animate-neural-pulse"
        />

        <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8 space-y-16">
          {/* Heading */}
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              {copy.agentsEyebrow}
            </p>
            <h2
              className="font-editorial mt-3 text-white"
              style={{
                fontSize: 'clamp(2.1rem, 4.4vw, 3.5rem)',
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                textWrap: 'balance',
              }}
            >
              {copy.agentsHeadingPrefix}{' '}
              <em className="italic text-emerald-400">{copy.agentsHeadingItalic}</em>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              {copy.agentsSubhead}
            </p>
          </div>

          {/* Interactive 4-Agent Switcher + Dynamic Workflow Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3">
              {copy.agents.map((agent) => {
                const selected = agent.id === activeAgentId;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setActiveAgentId(agent.id)}
                    className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer flex items-start gap-3.5 ${
                      selected
                        ? 'bg-gradient-to-r from-emerald-950/90 to-[#171a21] border-emerald-500/60 shadow-lg shadow-emerald-950/50'
                        : 'bg-[#15171d]/90 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10 shrink-0">
                      {getAgentIcon(agent.id)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-white text-sm sm:text-base truncate">
                          {agent.name}
                        </h3>
                        <span className="font-mono text-[11px] text-emerald-400 shrink-0">
                          {agent.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {agent.role}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-500 border-t border-white/8 pt-2">
                        <span>{agent.metric}</span>
                        <span className="text-emerald-400">Inspect Trace →</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-[24px] bg-[#15171d] border border-white/12 p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-mono text-xs sm:text-sm text-emerald-400 font-semibold tracking-wide">
                    {copy.telemetryTitle}
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  Cloud Firestore · PKT Node
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${lang}-${activeAgent.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl bg-[#0d0e11] border border-white/10 p-4 font-mono text-xs space-y-1.5">
                    <p className="text-slate-500"># Incoming Shopkeeper Event</p>
                    <p className="text-amber-300 leading-relaxed">{activeAgent.prompt}</p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30 shrink-0">
                        01 · Intent Router
                      </span>
                      <span className="text-slate-300">
                        Classified Domain: <strong className="text-white">{activeAgent.classifiedDomain}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30 shrink-0">
                        02 · Tool Invocation
                      </span>
                      <div className="flex flex-wrap gap-1.5" dir="ltr">
                        {activeAgent.tools.map((tool) => (
                          <code
                            key={tool}
                            className="rounded bg-white/8 px-2 py-0.5 font-mono text-[11px] text-amber-300"
                          >
                            {tool}
                          </code>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-start gap-2.5">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30 shrink-0">
                        03 · Agent Handoff
                      </span>
                      <span className="text-slate-300 leading-relaxed flex-1">
                        {activeAgent.handoff}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-start gap-2.5">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30 shrink-0">
                        04 · Atomic Result
                      </span>
                      <span className="text-emerald-200 font-medium leading-relaxed flex-1">
                        {activeAgent.outcome}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Visual Network Architecture Banner */}
              <div className="mt-6 relative overflow-hidden rounded-2xl border border-white/10 aspect-[16/7] bg-[#0d0e11]">
                <ShowcaseImage
                  src="/src/assets/images/ai_network_architecture_1796124084722.jpg"
                  alt="AI multi-agent orchestrator network diagram"
                  className="h-full w-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0e11] via-[#0d0e11]/35 to-transparent flex items-end p-4">
                  <div className="flex items-center justify-between w-full gap-4">
                    <span className="text-xs font-medium text-white flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-emerald-400 shrink-0" />
                      Interactive Multi-Agent Topology Active
                    </span>
                    <button
                      type="button"
                      onClick={onStartClick}
                      className="text-xs font-semibold text-emerald-300 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Try Live →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live System Flow Visualization on Showcase */}
          <SystemFlowGraph
            variant="showcase"
            onOpenAssistant={onStartClick}
          />
        </div>
      </section>

      {/* SECTION: AI-Powered Features with Generated Visuals + Smart Insights */}
      <section className="bg-white dark:bg-[#121316] py-20 transition-colors duration-300">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 space-y-16">
          <div className="max-w-3xl">
            <p className="text-[14px] text-[#979799]">{copy.featuresEyebrow}</p>
            <h2
              className="font-editorial mt-3 text-[#17191c] dark:text-[#f5f5f6]"
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.1rem)',
                lineHeight: 1.18,
                letterSpacing: '-0.02em',
                textWrap: 'balance',
              }}
            >
              {copy.featuresHeading}
            </h2>
            <p className="mt-3 text-[17px] leading-[1.45] text-[#777b86] dark:text-[#9aa0ab]">
              {copy.featuresSubhead}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {copy.featureCards.map((card, i) => (
              <motion.article
                key={card.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="rounded-[24px] border border-[#ececec] dark:border-white/10 bg-[#fafafb] dark:bg-[#191b1f] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#15171d]">
                  <ShowcaseImage
                    src={card.image}
                    alt={card.alt}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="font-mono text-xs text-emerald-800 dark:text-emerald-400">
                      {card.label}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-[#17191c] dark:text-[#f5f5f6] leading-snug">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#777b86] dark:text-[#9aa0ab] leading-relaxed">
                      {card.body}
                    </p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Smart Insights & Proactive Decisions */}
          <div className="rounded-[24px] border border-[#ececec] dark:border-white/10 bg-[#f2f2f3]/70 dark:bg-[#17191f] p-6 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[13px] font-mono uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  {copy.insightsEyebrow}
                </p>
                <h3 className="font-editorial mt-2 text-2xl sm:text-3xl text-[#17191c] dark:text-[#f5f5f6]">
                  {copy.insightsHeading}
                </h3>
              </div>
              <button
                type="button"
                onClick={onStartClick}
                className="inline-flex items-center gap-2 rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-5 py-2.5 text-sm font-medium text-white dark:text-[#17191c] hover:opacity-90 transition-opacity cursor-pointer"
              >
                {copy.ctaButton} <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {copy.insights.map((ins, idx) => (
                <div
                  key={ins.badge}
                  className="rounded-2xl bg-white dark:bg-[#121316] border border-black/5 dark:border-white/10 p-5 space-y-2.5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                    {idx === 0 ? (
                      <TrendingUp className="h-4 w-4 shrink-0" />
                    ) : idx === 1 ? (
                      <Bot className="h-4 w-4 shrink-0" />
                    ) : (
                      <WifiOff className="h-4 w-4 shrink-0" />
                    )}
                    <span>{ins.badge}</span>
                  </div>
                  <h4 className="text-base font-semibold text-[#17191c] dark:text-[#f5f5f6]">
                    {ins.title}
                  </h4>
                  <p className="text-sm text-[#777b86] dark:text-[#9aa0ab] leading-relaxed">
                    {ins.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Real-World Use Cases + Why Different + Impact */}
      <section className="bg-[#fafafb] dark:bg-[#15171b] py-20 border-t border-[#f2f2f3] dark:border-white/8 transition-colors duration-300">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 space-y-16">
          {/* Real-World Use Cases */}
          <div>
            <div className="max-w-2xl">
              <p className="text-[14px] text-[#979799]">{copy.useCasesEyebrow}</p>
              <h2
                className="font-editorial mt-2 text-[#17191c] dark:text-[#f5f5f6]"
                style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.65rem)', lineHeight: 1.2 }}
              >
                {copy.useCasesHeading}
              </h2>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {copy.useCases.map((uc) => (
                <div
                  key={uc.scenario}
                  className="rounded-2xl bg-white dark:bg-[#191b1f] border border-[#ececec] dark:border-white/10 p-6 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 dark:text-emerald-400">
                    <Layers className="h-4 w-4 shrink-0" />
                    <span>{uc.scenario}</span>
                  </div>
                  <p className="text-sm text-[#777b86] dark:text-[#9aa0ab]">
                    <strong className="text-[#17191c] dark:text-[#f5f5f6]">Challenge:</strong>{' '}
                    {uc.problem}
                  </p>
                  <p className="text-sm text-[#17191c]/85 dark:text-[#e5e5e7] leading-relaxed">
                    <strong className="text-emerald-800 dark:text-emerald-400">AI Flow:</strong>{' '}
                    {uc.solution}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Why This Solution Is Different */}
          <div className="rounded-[24px] bg-white dark:bg-[#191b1f] border border-[#ececec] dark:border-white/10 overflow-hidden">
            <div className="px-6 py-6 sm:px-8 border-b border-[#f2f2f3] dark:border-white/10">
              <p className="text-[13px] font-mono text-[#979799]">{copy.diffEyebrow}</p>
              <h3 className="font-editorial mt-1.5 text-2xl sm:text-3xl text-[#17191c] dark:text-[#f5f5f6]">
                {copy.diffHeading}
              </h3>
            </div>
            <div className="divide-y divide-[#f2f2f3] dark:divide-white/8">
              {copy.diffRows.map((row) => (
                <div
                  key={row.dimension}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 px-6 py-4 sm:px-8 items-center text-sm"
                >
                  <div className="md:col-span-3 font-semibold text-[#17191c] dark:text-[#f5f5f6]">
                    {row.dimension}
                  </div>
                  <div className="md:col-span-4 text-[#777b86] dark:text-[#9aa0ab]">
                    {row.traditional}
                  </div>
                  <div className="md:col-span-5 flex items-center gap-2 font-medium text-emerald-900 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{row.dukaandost}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Impact & Key Benefits */}
          <div>
            <div className="max-w-2xl">
              <p className="text-[14px] text-[#979799]">{copy.impactEyebrow}</p>
              <h3
                className="font-editorial mt-2 text-[#17191c] dark:text-[#f5f5f6]"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)', lineHeight: 1.2 }}
              >
                {copy.impactHeading}
              </h3>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
              {copy.impactCards.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl bg-[#17191c] dark:bg-[#191b1f] border border-white/10 p-6 text-white"
                >
                  <p className="font-display text-3xl font-bold text-emerald-400 tabular-nums" dir="ltr">
                    {item.stat}
                  </p>
                  <p className="mt-1.5 text-base font-medium text-white">{item.label}</p>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
