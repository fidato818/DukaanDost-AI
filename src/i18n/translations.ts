import type { LanguagePreference } from '../types/domain';
import type { NavTab } from '../store/shopSlice';

export interface ComposerSample {
  prompt: string;
  tool: string;
  outcome: string;
  amount: string;
}

export interface TranslationBundle {
  nav: {
    product: string;
    capabilities: string;
    workflow: string;
    signIn: string;
    signInArrow: string;
    getStarted: string;
  };
  hero: {
    eyebrow: string;
    headlinePrefix: string;
    headlineItalic: string;
    subhead: string;
    primaryCta: string;
    secondaryCta: string;
    catalogTitle: string;
    salesLabel: string;
    salesDelta: string;
    udhaarLabel: string;
    udhaarDelta: string;
    composerPlaceholder: string;
    samples: ComposerSample[];
  };
  capabilities: {
    headingPrefix: string;
    headingItalic: string;
    headingSuffix: string;
    subhead: string;
    cards: Array<{
      tag: string;
      title: string;
      description: string;
      linkLabel: string;
      sampleIndex: number;
    }>;
  };
  workflow: {
    eyebrow: string;
    heading: string;
    steps: Array<{
      num: string;
      title: string;
      body: string;
    }>;
    spotlightEyebrow: string;
    spotlightQuote: string;
    spotlightAttribution: string;
    spotlightMetrics: Array<{ value: string; label: string }>;
  };
  auth: {
    sectionEyebrow: string;
    sectionHeading: string;
    sectionSubhead: string;
    tabSignIn: string;
    tabCreateShop: string;
    shopNameLabel: string;
    shopNamePlaceholder: string;
    ownerNameLabel: string;
    ownerNamePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    emailLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    forgotPassword: string;
    submitSignIn: string;
    submitCreateShop: string;
    submitReset: string;
    submitting: string;
    backToSignIn: string;
    or: string;
    continueGoogle: string;
    verifyEyebrow: string;
    verifyHeading: string;
    verifyBodyPrefix: string;
    verifyBodySuffix: string;
    verifyCheckBtn: string;
    verifyCheckingBtn: string;
    verifyResendBtn: string;
    verifySwitchBtn: string;
  };
  footer: {
    tagline: string;
    lightMode: string;
    darkMode: string;
    backToTop: string;
    copyright: string;
    poweredBy: string;
  };
  shell: {
    navLabels: Record<NavTab, string>;
    shortLabels: Record<NavTab, string>;
    groupTitles: {
      operations: string;
      records: string;
      system: string;
    };
    askAgent: string;
    allScreens: string;
    loadingWorkspace: string;
  };
  chat: {
    title: string;
    subtitle: string;
    voiceAutoSend: string;
    on: string;
    off: string;
    trySampleInvoice: string;
    newChat: string;
    speak: string;
    stop: string;
    transcribing: string;
    send: string;
    listenReply: string;
    stopAudio: string;
    confirmSave: string;
    savingDb: string;
    cancel: string;
    cancelledNote: string;
    busyThinking: string;
    placeholderIdle: string;
    placeholderListening: string;
    placeholderTranscribing: string;
    quickPrompts: string[];
  };
  dashboard: {
    openAssistant: string;
    todaySales: string;
    receiptsToday: string;
    estProfit: string;
    profitNote: string;
    outstandingUdhaar: string;
    activeCustomers: string;
    lowStockAlerts: string;
    draftPosPending: string;
    lowStockTitle: string;
    viewInventory: string;
    allStockHealthy: string;
    recentSalesTitle: string;
    allSales: string;
    itemsUnit: string;
  };
}

export const TRANSLATIONS: Record<LanguagePreference, TranslationBundle> = {
  english: {
    nav: {
      product: 'Product',
      capabilities: 'Capabilities',
      workflow: 'Workflow',
      signIn: 'Sign In',
      signInArrow: 'Sign in →',
      getStarted: 'Get started',
    },
    hero: {
      eyebrow: 'Kiryana Operations · Urdu, Roman Urdu & English',
      headlinePrefix: 'Run your kiryana',
      headlineItalic: 'with just your voice',
      subhead:
        'Speak sales in Roman Urdu, scan wholesale distributor bills, and reconcile customer udhaar on an editorial ledger built for Pakistani retailers.',
      primaryCta: 'Get started',
      secondaryCta: 'Sign in to shop',
      catalogTitle: 'Live Catalog Snapshot',
      salesLabel: 'Counter Sales · Today',
      salesDelta: '↑ 2.4x vs last week',
      udhaarLabel: 'Udhaar Collected',
      udhaarDelta: '↑ +14.2% this week',
      composerPlaceholder: 'Ask anything in Urdu, Roman Urdu, or English…',
      samples: [
        {
          prompt: 'Sold 5 kg sugar and 2 packs Tapal tea today, update stock',
          tool: 'create_sale() · Cash Counter',
          outcome: 'Deducts 5 kg Sugar + 2 packs Tapal Danedar · Ready to confirm',
          amount: 'Rs 1,680',
        },
        {
          prompt: 'Ali Raza repaid Rs 2,000 from his udhaar balance',
          tool: 'record_credit_repayment() · Khata',
          outcome: 'Credits Rs 2,000 toward balance · Remaining udhaar Rs 1,250',
          amount: 'Rs 2,000',
        },
        {
          prompt: 'Scan this wholesale distributor bill and add items to stock',
          tool: 'record_purchase() · Invoice Vision',
          outcome: 'Extracts 4 supplier line items & updates cost price in PKR',
          amount: 'Rs 18,450',
        },
      ],
    },
    capabilities: {
      headingPrefix: 'Built for how neighbourhood shops',
      headingItalic: 'actually',
      headingSuffix: 'operate',
      subhead:
        'No cluttered spreadsheets or rigid POS trees. Every conversation routes directly to verified store tools.',
      cards: [
        {
          tag: 'Voice & POS',
          title: 'Speak sales in Urdu, Roman Urdu, or English',
          description:
            'Record counter sales mid-rush without tapping through menus. DukaanDost resolves local aliases like cheeni, atta, and chawal and calculates live PKR margins.',
          linkLabel: 'Explore voice POS →',
          sampleIndex: 0,
        },
        {
          tag: 'Multimodal OCR',
          title: 'Read handwritten and printed supplier bills',
          description:
            'Snap a wholesale distributor memo to extract line items, quantities, and unit costs, then review discrepancies before adding stock.',
          linkLabel: 'See invoice capture →',
          sampleIndex: 2,
        },
        {
          tag: 'Udhaar Khata',
          title: 'Track credit, partial wapsi, and daily closing',
          description:
            'Keep every customer credit balance tied to receipts with one-tap confirmation cards and Pakistan Standard Time end-of-day reconciliation.',
          linkLabel: 'Try udhaar ledger →',
          sampleIndex: 1,
        },
      ],
    },
    workflow: {
      eyebrow: 'Human-in-the-loop ledger',
      heading: 'Every number reviewed before it touches your khata',
      steps: [
        {
          num: '01',
          title: 'Speak or upload a bill photo',
          body: 'Talk naturally in Roman Urdu, Urdu, or English — or attach a wholesale distributor invoice at the counter.',
        },
        {
          num: '02',
          title: 'Agent checks live shop records',
          body: 'DukaanDost queries your isolated catalog, verifies customer udhaar balances, and flags low-stock thresholds.',
        },
        {
          num: '03',
          title: 'Confirm once to save atomically',
          body: 'Nothing writes silently. Review the structured PKR card and tap Confirm to commit directly to Cloud Firestore.',
        },
      ],
      spotlightEyebrow: 'Retail Spotlight · Lahore & Karachi Kiryana',
      spotlightQuote:
        '“Before DukaanDost, closing my daily cash and udhaar register took forty minutes after midnight. Now I speak the last sale, check my low-stock list, and close in two taps.”',
      spotlightAttribution:
        'Haji Tariq · Al-Madina Kiryana Store · PKR & Offline IndexedDB Ready',
      spotlightMetrics: [
        { value: '3 Langs', label: 'Urdu · Roman · EN' },
        { value: '13 Tools', label: 'Sales, Stock, OCR' },
        { value: '1-Tap', label: 'Atomic Confirm' },
      ],
    },
    auth: {
      sectionEyebrow: 'Per-shop Cloud Firestore isolation',
      sectionHeading: 'Open your shop workspace',
      sectionSubhead:
        'Sign in with Google or create a verified shopkeeper account. Every item, sale, and customer khata belongs strictly to your store.',
      tabSignIn: 'Sign in',
      tabCreateShop: 'Create shop',
      shopNameLabel: 'Shop name',
      shopNamePlaceholder: 'Al-Madina Kiryana Store',
      ownerNameLabel: 'Owner name',
      ownerNamePlaceholder: 'Haji Tariq',
      cityLabel: 'City',
      cityPlaceholder: 'Lahore',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Minimum 6 characters',
      forgotPassword: 'Forgot password?',
      submitSignIn: 'Sign in',
      submitCreateShop: 'Create shop account',
      submitReset: 'Send password reset link',
      submitting: 'Please wait...',
      backToSignIn: 'Back to email sign in',
      or: 'or',
      continueGoogle: 'Continue with Google',
      verifyEyebrow: 'Email verification required',
      verifyHeading: 'Verify your email address',
      verifyBodyPrefix: 'We sent a verification link to',
      verifyBodySuffix:
        'Open the link in your inbox, then tap below to enter your isolated store ledger.',
      verifyCheckBtn: "I've verified — Open my shop",
      verifyCheckingBtn: 'Checking verification...',
      verifyResendBtn: 'Resend email',
      verifySwitchBtn: 'Switch account',
    },
    footer: {
      tagline:
        'Voice-first multimodal operations agent for Pakistani kiryana stores — PKR currency, Asia/Karachi (PKT), and shop-isolated Cloud Firestore.',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      backToTop: 'Back to top',
      copyright: '© 2026 DukaanDost AI · Built for Pakistani Kiryana Retailers',
      // poweredBy: 'Urdu · Roman Urdu · English · Powered by Gemini & Firebase',
      poweredBy: "Urdu · Roman Urdu · English · Powered by Million's One",
    },
    shell: {
      navLabels: {
        assistant: 'AI Assistant',
        dashboard: 'Dashboard',
        sales: 'Sales & POS',
        purchases: 'Purchases & POs',
        inventory: 'Inventory',
        customers: 'Customers & Udhaar',
        reports: 'Reports & Closing',
        profile: 'User Profile',
        transactions: 'Transaction History',
        settings: 'Business Settings',
      },
      shortLabels: {
        assistant: 'Assistant',
        dashboard: 'Home',
        sales: 'Sales',
        purchases: 'Purchases',
        inventory: 'Stock',
        customers: 'Udhaar',
        reports: 'Reports',
        profile: 'Profile',
        transactions: 'History',
        settings: 'Settings',
      },
      groupTitles: {
        operations: 'Daily Operations',
        records: 'Stock & Khata',
        system: 'Analytics & Shop',
      },
      askAgent: 'Ask AI Agent',
      allScreens: 'All Shop Screens',
      loadingWorkspace: 'Loading your DukaanDost shop workspace...',
    },
    chat: {
      title: 'DukaanDost AI Assistant',
      subtitle: 'Urdu · Roman Urdu · English · Voice & Invoice Camera',
      voiceAutoSend: 'Voice Auto-Send',
      on: 'On',
      off: 'Off',
      trySampleInvoice: 'Try Sample Invoice',
      newChat: 'New Chat',
      speak: 'Speak',
      stop: 'Stop',
      transcribing: 'Transcribing...',
      send: 'Send',
      listenReply: 'Listen',
      stopAudio: 'Stop Audio',
      confirmSave: 'Confirm & Update Database',
      savingDb: 'Saving to Database...',
      cancel: 'Cancel',
      cancelledNote: 'Cancelled by shopkeeper. No changes written to database.',
      busyThinking: 'DukaanDost Agent is checking live shop records and planning tools...',
      placeholderIdle: 'Type or speak a command (e.g. "Sold 5 kg sugar today")...',
      placeholderListening: 'Listening... tap Stop when finished',
      placeholderTranscribing: 'Transcribing voice...',
      quickPrompts: [
        'Sold 5 kg sugar today, update inventory stock.',
        'Ali repaid Rs 2,000 from his udhaar balance.',
        'Which items are running low on stock?',
        "Show me today's total sales and estimated profit.",
        'Close the shop for today and generate daily summary.',
      ],
    },
    dashboard: {
      openAssistant: 'Open AI Assistant',
      todaySales: "Today's Sales",
      receiptsToday: 'receipt(s) recorded today',
      estProfit: 'Est. Gross Profit (Today)',
      profitNote: 'Based on live item cost vs sale price',
      outstandingUdhaar: 'Outstanding Udhaar',
      activeCustomers: 'active customer(s)',
      lowStockAlerts: 'Low-Stock Alerts',
      draftPosPending: 'draft purchase order(s) pending',
      lowStockTitle: 'Low-Stock Replenishment',
      viewInventory: 'View Inventory',
      allStockHealthy: 'All products are above reorder levels.',
      recentSalesTitle: 'Recent Sales',
      allSales: 'All Sales',
      itemsUnit: 'items',
    },
  },

  roman_urdu: {
    nav: {
      product: 'Product',
      capabilities: 'Khasusiyat',
      workflow: 'Tareeqa',
      signIn: 'Sign In',
      signInArrow: 'Sign in →',
      getStarted: 'Shuru karein',
    },
    hero: {
      eyebrow: 'Pakistani Kiryana Operations · Urdu, Roman Urdu aur English',
      headlinePrefix: 'Apni dukan chalayein',
      headlineItalic: 'sirf bol kar',
      subhead:
        'Roman Urdu mein bikri likhwayein, wholesale distributor ke bill scan karein, aur gahakon ka udhaar khata aik saaf digital register par sambhalein.',
      primaryCta: 'Dukan shuru karein',
      secondaryCta: 'Shop sign in',
      catalogTitle: 'Live Stock Snapshot',
      salesLabel: 'Aaj Ki Bikri',
      salesDelta: '↑ Pichle hafte se 2.4x',
      udhaarLabel: 'Udhaar Wasooli',
      udhaarDelta: '↑ +14.2% is hafte',
      composerPlaceholder: 'Urdu, Roman Urdu ya English mein kuch bhi poochein…',
      samples: [
        {
          prompt: 'Aj 5 kilo cheeni aur 2 pack Tapal chai sale hui hai',
          tool: 'create_sale() · Cash Counter',
          outcome: '5 kg Cheeni aur 2 pack Tapal kam karega · Tasdeeq ke liye tayyar',
          amount: 'Rs 1,680',
        },
        {
          prompt: 'Ali Raza ne 2,000 rupay udhaar wapas kiye',
          tool: 'record_credit_repayment() · Khata',
          outcome: 'Rs 2,000 jama · Ali Raza ka baqaya ab Rs 1,250',
          amount: 'Rs 2,000',
        },
        {
          prompt: 'Is wholesale distributor bill ko scan karke stock mein daalo',
          tool: 'record_purchase() · Invoice Vision',
          outcome: '4 items aur wholesale rates PKR mein extract ho gaye',
          amount: 'Rs 18,450',
        },
      ],
    },
    capabilities: {
      headingPrefix: 'Har mohallay ki kiryana dukan ke',
      headingItalic: 'asli kaam',
      headingSuffix: 'ke liye',
      subhead:
        'Na mushkil spreadsheets, na lambay POS menus. Har baat seedha aapki dukan ke live tools tak jati hai.',
      cards: [
        {
          tag: 'Voice aur POS',
          title: 'Urdu ya Roman Urdu mein bol kar bikri darj karein',
          description:
            'Rash ke waqt bina typing kiye sale likhwayein. DukaanDost cheeni, atta, chawal jaise lafz khud pehchanta hai aur munafa nikalta hai.',
          linkLabel: 'Voice POS dekhein →',
          sampleIndex: 0,
        },
        {
          tag: 'Bill Photo OCR',
          title: 'Hath se likhay ya printed distributor bill parhein',
          description:
            'Wholesale bill ki tasveer kheenchein — agent har item, miqdaar aur rate nikal kar stock update karne se pehle aapko dikhata hai.',
          linkLabel: 'Invoice scan dekhein →',
          sampleIndex: 2,
        },
        {
          tag: 'Udhaar Khata',
          title: 'Udhaar, wapsi aur rozana hisaab kitab mukammal',
          description:
            'Har gahak ka udhaar raseed se jura rehta hai. Raat ko ek tap par din ki bikri, naqad aur munafa close karein.',
          linkLabel: 'Udhaar khata aazmayein →',
          sampleIndex: 1,
        },
      ],
    },
    workflow: {
      eyebrow: 'Tasdeeq ke baad mehfooz hisaab',
      heading: 'Aapki ijazat ke bina khate mein kuch nahi likha jata',
      steps: [
        {
          num: '01',
          title: 'Bolein ya bill ki photo upload karein',
          body: 'Roman Urdu, Urdu ya English mein bol kar batayein ya wholesale parchi ki tasveer lagayein.',
        },
        {
          num: '02',
          title: 'Agent dukan ka live record check karta hai',
          body: 'DukaanDost aapke store catalog ki qeematein, stock aur gahak ka purana udhaar khud check karta hai.',
        },
        {
          num: '03',
          title: 'Ek tap par Confirm aur database update',
          body: 'Saaf PKR card par details dekhein aur Confirm dabayein — stock aur khata foran Cloud Firestore mein save ho jata hai.',
        },
      ],
      spotlightEyebrow: 'Lahore aur Karachi Kiryana Tajurba',
      spotlightQuote:
        '“DukaanDost se pehle raat ko cash aur udhaar ka register milane mein chalees minute lagte thay. Ab aakhri bikri bolta hoon, kam maal dekhta hoon, aur do tap mein dukan close.”',
      spotlightAttribution:
        'Haji Tariq · Al-Madina Kiryana Store · PKR aur Offline Sync Ke Sath',
      spotlightMetrics: [
        { value: '3 Zubanein', label: 'Urdu · Roman · EN' },
        { value: '13 Tools', label: 'Bikri, Stock, OCR' },
        { value: '1-Tap', label: 'Fori Tasdeeq' },
      ],
    },
    auth: {
      sectionEyebrow: 'Har dukan ka alag mehfooz Cloud hisaab',
      sectionHeading: 'Apni dukan ka workspace kholein',
      sectionSubhead:
        'Google se sign in karein ya naya verified account banayein. Aapka stock, bikri aur udhaar sirf aapki dukan tak mehdood rehta hai.',
      tabSignIn: 'Sign in',
      tabCreateShop: 'Nayi dukan banayein',
      shopNameLabel: 'Dukan ka naam',
      shopNamePlaceholder: 'Al-Madina Kiryana Store',
      ownerNameLabel: 'Malik ka naam',
      ownerNamePlaceholder: 'Haji Tariq',
      cityLabel: 'Shehar',
      cityPlaceholder: 'Lahore',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Kam az kam 6 haroof',
      forgotPassword: 'Password bhool gaye?',
      submitSignIn: 'Email se sign in karein',
      submitCreateShop: 'Dukan account banayein',
      submitReset: 'Password reset link bhejein',
      submitting: 'Intezar karein...',
      backToSignIn: 'Email sign in par wapas jayein',
      or: 'ya',
      continueGoogle: 'Google se jaari rakhein',
      verifyEyebrow: 'Email tasdeeq zaroori hai',
      verifyHeading: 'Apna email verify karein',
      verifyBodyPrefix: 'Humne verification link bheja hai:',
      verifyBodySuffix:
        'Apne inbox mein link kholein, phir dukan kholne ke liye neeche dabayein.',
      verifyCheckBtn: 'Verify ho gaya — Dukan kholein',
      verifyCheckingBtn: 'Tasdeeq check ho rahi hai...',
      verifyResendBtn: 'Email dobara bhejein',
      verifySwitchBtn: 'Account badlein',
    },
    footer: {
      tagline:
        'Pakistani kiryana dukanon ke liye aawaz aur tasveer se chalne wala AI munshi — PKR currency, PKT waqt aur mehfooz Cloud Firestore.',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      backToTop: 'Upar jayein',
      copyright: '© 2026 DukaanDost AI · Pakistani Kiryana Dukanon Ke Liye',
      poweredBy: 'Urdu · Roman Urdu · English · Gemini aur Firebase',
    },
    shell: {
      navLabels: {
        assistant: 'AI Madadgar',
        dashboard: 'Dashboard',
        sales: 'Bikri aur POS',
        purchases: 'Khareedari aur PO',
        inventory: 'Stock / Maal',
        customers: 'Gahak aur Udhaar',
        reports: 'Reports aur Closing',
        profile: 'User Profile',
        transactions: 'Transaction History',
        settings: 'Dukan Settings',
      },
      shortLabels: {
        assistant: 'AI',
        dashboard: 'Home',
        sales: 'Bikri',
        purchases: 'Bill',
        inventory: 'Stock',
        customers: 'Udhaar',
        reports: 'Report',
        profile: 'Profile',
        transactions: 'History',
        settings: 'Settings',
      },
      groupTitles: {
        operations: 'Rozana Kaam',
        records: 'Maal aur Khata',
        system: 'Hisaab aur Settings',
      },
      askAgent: 'AI se Poochein',
      allScreens: 'Tamam Screens',
      loadingWorkspace: 'Aapki DukaanDost workspace khul rahi hai...',
    },
    chat: {
      title: 'DukaanDost AI Assistant',
      subtitle: 'Urdu · Roman Urdu · English · Aawaz aur Bill Camera',
      voiceAutoSend: 'Aawaz Auto-Send',
      on: 'On',
      off: 'Off',
      trySampleInvoice: 'Sample Bill Dekhein',
      newChat: 'Nayi Baat',
      speak: 'Bolein',
      stop: 'Rokein',
      transcribing: 'Samajh raha hai...',
      send: 'Bhejein',
      listenReply: 'Sunain',
      stopAudio: 'Aawaz Band',
      confirmSave: 'Confirm karein aur Save karein',
      savingDb: 'Save ho raha hai...',
      cancel: 'Cancel',
      cancelledNote: 'Dukandar ne cancel kiya. Database mein koi tabdeeli nahi hui.',
      busyThinking: 'DukaanDost Agent live records check aur tools plan kar raha hai...',
      placeholderIdle: 'Bol kar ya likh kar batayein (maslan "Aj 5 kilo cheeni sale hui")...',
      placeholderListening: 'Sun raha hoon... mukammal hone par Stop dabayein',
      placeholderTranscribing: 'Aawaz likhi ja rahi hai...',
      quickPrompts: [
        'Aj 5 kilo cheeni sale hui hai, stock update karo.',
        'Ali ne 2,000 rupay udhaar wapas kiye.',
        'Kaun si items khatam hone wali hain?',
        'Mujhe aj ki total sales aur profit batao.',
        'Aj ki dukan close karo aur daily summary banao.',
      ],
    },
    dashboard: {
      openAssistant: 'AI Assistant Kholein',
      todaySales: 'Aaj Ki Bikri',
      receiptsToday: 'raseed(ein) aaj darj hui',
      estProfit: 'Aaj Ka Andaazan Munafa',
      profitNote: 'Live khareed aur farokht ki qeemat par',
      outstandingUdhaar: 'Baqaya Udhaar',
      activeCustomers: 'gahakon par baqaya',
      lowStockAlerts: 'Kam Stock Alerts',
      draftPosPending: 'draft purchase order(s) baqi',
      lowStockTitle: 'Kam Stock Mangwana Hai',
      viewInventory: 'Stock Dekhein',
      allStockHealthy: 'Tamam items ka stock poora hai.',
      recentSalesTitle: 'Haaliya Bikri',
      allSales: 'Tamam Bikri',
      itemsUnit: 'items',
    },
  },

  urdu: {
    nav: {
      product: 'پروڈکٹ',
      capabilities: 'خصوصیات',
      workflow: 'طریقہ کار',
      signIn: 'سائن ان',
      signInArrow: 'سائن ان ←',
      getStarted: 'شروع کریں',
    },
    hero: {
      eyebrow: 'پاکستانی کریانہ اسٹورز · اردو، رومن اردو اور انگریزی',
      headlinePrefix: 'اپنی دکان چلائیں',
      headlineItalic: 'صرف بول کر',
      subhead:
        'اردو یا رومن اردو میں روزانہ کی فروخت درج کریں، ہول سیل سپلائر بل اسکین کریں اور گاہکوں کا ادھار کھاتہ ایک صاف ڈیجیٹل رجسٹر پر سنبھالیں۔',
      primaryCta: 'دکان شروع کریں',
      secondaryCta: 'دکان میں سائن ان',
      catalogTitle: 'لائیو اسٹاک کا خلاصہ',
      salesLabel: 'آج کی فروخت',
      salesDelta: 'گزشتہ ہفتے سے 2.4x اضافہ ↑',
      udhaarLabel: 'ادھار وصولی',
      udhaarDelta: 'اس ہفتے +14.2% ↑',
      composerPlaceholder: 'اردو، رومن اردو یا انگریزی میں کچھ بھی پوچھیں…',
      samples: [
        {
          prompt: 'آج 5 کلو چینی اور 2 پیک ٹپال چائے فروخت ہوئی ہے',
          tool: 'create_sale() · کیش کاؤنٹر',
          outcome: '5 کلو چینی اور 2 پیک ٹپال کم ہوں گے · تصدیق کے لیے تیار',
          amount: 'Rs 1,680',
        },
        {
          prompt: 'علی رضا نے 2,000 روپے ادھار واپس کیے',
          tool: 'record_credit_repayment() · کھاتہ',
          outcome: '2,000 روپے جمع · علی رضا کا بقایا اب Rs 1,250',
          amount: 'Rs 2,000',
        },
        {
          prompt: 'اس ہول سیل سپلائر بل کو اسکین کر کے اسٹاک میں شامل کریں',
          tool: 'record_purchase() · بل اسکین',
          outcome: '4 آئٹمز اور ہول سیل ریٹ PKR میں نکال لیے گئے',
          amount: 'Rs 18,450',
        },
      ],
    },
    capabilities: {
      headingPrefix: 'محلے کی ہر کریانہ دکان کے',
      headingItalic: 'اصل کام',
      headingSuffix: 'کے لیے تیار',
      subhead:
        'نہ مشکل ایکسل شیٹس اور نہ پیچیدہ مینیو۔ آپ کی ہر بات براہِ راست دکان کے لائیو ٹولز سے جڑتی ہے۔',
      cards: [
        {
          tag: 'آواز اور فروخت',
          title: 'اردو یا رومن اردو میں بول کر فروخت درج کریں',
          description:
            'رش کے وقت بغیر ٹائپ کیے سیل لکھوائیں۔ دکان دوست چینی، آٹا، چاول جیسے نام خود سمجھتا ہے اور منافع نکالتا ہے۔',
          linkLabel: 'وائس پی او ایس دیکھیں ←',
          sampleIndex: 0,
        },
        {
          tag: 'بل فوٹو اسکین',
          title: 'ہاتھ سے لکھے یا پرنٹڈ سپلائر بل پڑھیں',
          description:
            'ہول سیل بل کی تصویر کھینچیں — ایجنٹ ہر آئٹم، مقدار اور قیمت نکال کر اسٹاک اپ ڈیٹ کرنے سے پہلے آپ کو دکھاتا ہے۔',
          linkLabel: 'انوائس اسکین دیکھیں ←',
          sampleIndex: 2,
        },
        {
          tag: 'ادھار کھاتہ',
          title: 'ادھار، واپسی اور روزانہ کلوزنگ مکمل',
          description:
            'ہر گاہک کا ادھار رسید کے ساتھ محفوظ رہتا ہے۔ رات کو ایک کلک میں دن بھر کی فروخت اور منافع بند کریں۔',
          linkLabel: 'ادھار کھاتہ آزمائیں ←',
          sampleIndex: 1,
        },
      ],
    },
    workflow: {
      eyebrow: 'تصدیق کے بعد محفوظ کھاتہ',
      heading: 'آپ کی اجازت کے بغیر کھاتے میں کچھ درج نہیں ہوتا',
      steps: [
        {
          num: '01',
          title: 'بولیں یا بل کی تصویر اپ لوڈ کریں',
          body: 'اردو، رومن اردو یا انگریزی میں بول کر بتائیں یا سپلائر پرچی کی تصویر لگائیں۔',
        },
        {
          num: '02',
          title: 'ایجنٹ دکان کا لائیو ریکارڈ چیک کرتا ہے',
          body: 'دکان دوست آپ کے اسٹور کی قیمتیں، اسٹاک اور گاہک کا پرانا ادھار خود جانچتا ہے۔',
        },
        {
          num: '03',
          title: 'ایک کلک میں تصدیق اور محفوظ ریکارڈ',
          body: 'صاف PKR کارڈ پر تفصیل دیکھیں اور تصدیق دبائیں — اسٹاک اور کھاتہ فوراً کلاؤڈ فائر اسٹور میں محفوظ ہو جاتا ہے۔',
        },
      ],
      spotlightEyebrow: 'لاہور اور کراچی کریانہ تجربہ',
      spotlightQuote:
        '”دکان دوست سے پہلے رات کو کیش اور ادھار کا رجسٹر ملانے میں چالیس منٹ لگتے تھے۔ اب آخری فروخت بولتا ہوں، کم مال دیکھتا ہوں اور دو کلک میں دکان بند کر دیتا ہوں۔“',
      spotlightAttribution:
        'حاجی طارق · المدینہ کریانہ اسٹور · PKR اور آف لائن سہولت کے ساتھ',
      spotlightMetrics: [
        { value: '3 زبانیں', label: 'اردو · رومن · انگریزی' },
        { value: '13 ٹولز', label: 'فروخت، اسٹاک، اسکین' },
        { value: '1 کلک', label: 'فوری تصدیق' },
      ],
    },
    auth: {
      sectionEyebrow: 'ہر دکان کا الگ محفوظ کلاؤڈ ریکارڈ',
      sectionHeading: 'اپنی دکان کا ورک اسپیس کھولیں',
      sectionSubhead:
        'گوگل سے سائن ان کریں یا نیا تصدیق شدہ اکاؤنٹ بنائیں۔ آپ کا اسٹاک، فروخت اور ادھار صرف آپ کی دکان تک محدود رہتا ہے۔',
      tabSignIn: 'سائن ان',
      tabCreateShop: 'نئی دکان بنائیں',
      shopNameLabel: 'دکان کا نام',
      shopNamePlaceholder: 'المدینہ کریانہ اسٹور',
      ownerNameLabel: 'مالک کا نام',
      ownerNamePlaceholder: 'حاجی طارق',
      cityLabel: 'شہر',
      cityPlaceholder: 'لاہور',
      emailLabel: 'ای میل ایڈریس',
      passwordLabel: 'پاس ورڈ',
      passwordPlaceholder: 'کم از کم 6 حروف',
      forgotPassword: 'پاس ورڈ بھول گئے؟',
      submitSignIn: 'ای میل سے سائن ان کریں',
      submitCreateShop: 'دکان اکاؤنٹ بنائیں',
      submitReset: 'پاس ورڈ ری سیٹ لنک بھیجیں',
      submitting: 'انتظار فرمائیں...',
      backToSignIn: 'سائن ان پر واپس جائیں',
      or: 'یا',
      continueGoogle: 'گوگل کے ساتھ جاری رکھیں',
      verifyEyebrow: 'ای میل کی تصدیق ضروری ہے',
      verifyHeading: 'اپنا ای میل ویریفائی کریں',
      verifyBodyPrefix: 'ہم نے تصدیقی لنک بھیجا ہے:',
      verifyBodySuffix:
        'اپنے ان باکس میں لنک کھولیں، پھر دکان کھولنے کے لیے نیچے کلک کریں۔',
      verifyCheckBtn: 'تصدیق ہو گئی — دکان کھولیں',
      verifyCheckingBtn: 'تصدیق چیک ہو رہی ہے...',
      verifyResendBtn: 'ای میل دوبارہ بھیجیں',
      verifySwitchBtn: 'اکاؤنٹ تبدیل کریں',
    },
    footer: {
      tagline:
        'پاکستانی کریانہ دکانوں کے لیے آواز اور تصویر سے چلنے والا AI منشی — PKR کرنسی، پاکستان کا وقت اور محفوظ کلاؤڈ فائر اسٹور۔',
      lightMode: 'لائٹ موڈ',
      darkMode: 'ڈارک موڈ',
      backToTop: 'اوپر جائیں',
      copyright: '© 2026 DukaanDost AI · پاکستانی کریانہ دکانوں کے لیے',
      poweredBy: 'اردو · رومن اردو · انگریزی · جیمنائی اور فائربیس',
    },
    shell: {
      navLabels: {
        assistant: 'AI اسسٹنٹ',
        dashboard: 'ڈیش بورڈ',
        sales: 'فروخت اور پی او ایس',
        purchases: 'خریداری اور آرڈرز',
        inventory: 'اسٹاک / مال',
        customers: 'گاہک اور ادھار',
        reports: 'رپورٹس اور کلوزنگ',
        profile: 'صارف پروفائل',
        transactions: 'لین دین کی تاریخ',
        settings: 'دکان کی سیٹنگز',
      },
      shortLabels: {
        assistant: 'اسسٹنٹ',
        dashboard: 'ہوم',
        sales: 'فروخت',
        purchases: 'خریداری',
        inventory: 'اسٹاک',
        customers: 'ادھار',
        reports: 'رپورٹ',
        profile: 'پروفائل',
        transactions: 'ہسٹری',
        settings: 'سیٹنگز',
      },
      groupTitles: {
        operations: 'روزمرہ کاروبار',
        records: 'اسٹاک اور کھاتہ',
        system: 'تجزیہ اور سیٹنگز',
      },
      askAgent: 'AI سے پوچھیں',
      allScreens: 'تمام اسکرینز',
      loadingWorkspace: 'آپ کا دکان دوست ورک اسپیس لوڈ ہو رہا ہے...',
    },
    chat: {
      title: 'دکان دوست AI اسسٹنٹ',
      subtitle: 'اردو · رومن اردو · انگریزی · آواز اور بل کیمرہ',
      voiceAutoSend: 'آواز خودکار بھیجیں',
      on: 'آن',
      off: 'آف',
      trySampleInvoice: 'نمونہ بل آزمائیں',
      newChat: 'نئی گفتگو',
      speak: 'بولیں',
      stop: 'روکیں',
      transcribing: 'سمجھ رہا ہے...',
      send: 'بھیجیں',
      listenReply: 'سنیں',
      stopAudio: 'آواز بند کریں',
      confirmSave: 'تصدیق کریں اور محفوظ کریں',
      savingDb: 'محفوظ ہو رہا ہے...',
      cancel: 'منسوخ کریں',
      cancelledNote: 'دکاندار نے منسوخ کر دیا۔ ڈیٹا بیس میں کوئی تبدیلی نہیں کی گئی۔',
      busyThinking: 'دکان دوست ایجنٹ لائیو ریکارڈ چیک کر رہا ہے...',
      placeholderIdle: 'بول کر یا لکھ کر بتائیں (مثلاً "آج 5 کلو چینی فروخت ہوئی")...',
      placeholderListening: 'سن رہا ہوں... مکمل ہونے پر روکیں دبائیں',
      placeholderTranscribing: 'آواز لکھی جا رہی ہے...',
      quickPrompts: [
        'آج 5 کلو چینی فروخت ہوئی ہے، اسٹاک اپ ڈیٹ کریں۔',
        'علی نے 2,000 روپے ادھار واپس کیے ہیں۔',
        'کون سی اشیاء اسٹاک میں کم ہو رہی ہیں؟',
        'آج کی کل فروخت اور اندازاً منافع بتائیں۔',
        'آج کی دکان کلوز کریں اور روزانہ خلاصہ بنائیں۔',
      ],
    },
    dashboard: {
      openAssistant: 'AI اسسٹنٹ کھولیں',
      todaySales: 'آج کی فروخت',
      receiptsToday: 'رسیدیں آج درج ہوئیں',
      estProfit: 'آج کا اندازاً منافع',
      profitNote: 'لائیو خرید و فروخت کی قیمت کے مطابق',
      outstandingUdhaar: 'کل بقایا ادھار',
      activeCustomers: 'فعال گاہکوں کے ذمے',
      lowStockAlerts: 'کم اسٹاک الرٹس',
      draftPosPending: 'ڈرافٹ پرچیز آرڈرز باقی',
      lowStockTitle: 'کم اسٹاک کی فہرست',
      viewInventory: 'اسٹاک دیکھیں',
      allStockHealthy: 'تمام اشیاء کا اسٹاک مکمل ہے۔',
      recentSalesTitle: 'حالیہ فروخت',
      allSales: 'تمام فروخت',
      itemsUnit: 'اشیاء',
    },
  },
};
