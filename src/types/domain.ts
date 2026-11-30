export type LanguagePreference = 'roman_urdu' | 'urdu' | 'english';

export type ProductUnit =
  | 'kg'
  | 'litre'
  | 'pack'
  | 'bag'
  | 'bottle'
  | 'piece'
  | 'carton'
  | 'dozen';

export interface ShopProfile {
  ownerId: string;
  shopName: string;
  ownerName: string;
  city: string;
  phone: string;
  currency: 'PKR';
  languagePreference: LanguagePreference;
  overdueDaysThreshold: number;
  lowStockDefaultThreshold: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  urduName: string;
  aliases: string[];
  category: string;
  unit: ProductUnit;
  stockQty: number;
  reorderLevel: number;
  costPricePkr: number;
  sellingPricePkr: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  notes: string;
  outstandingBalancePkr: number;
  lastTransactionAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaleLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: ProductUnit;
  unitPricePkr: number;
  costPricePkr: number;
  lineTotalPkr: number;
}

export interface Sale {
  id: string;
  shopId: string;
  idempotencyKey: string;
  receiptNo: string;
  items: SaleLineItem[];
  totalAmountPkr: number;
  estimatedProfitPkr: number;
  paymentMethod: 'cash' | 'udhaar' | 'easypaisa_jazzcash' | 'split';
  paidAmountPkr: number;
  creditAmountPkr: number;
  customerId: string;
  customerName: string;
  source: 'agent_voice' | 'agent_text' | 'manual';
  notes: string;
  createdAt?: string;
}

export interface PurchaseLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: ProductUnit;
  unitCostPkr: number;
  sellingPricePkr: number;
  lineTotalPkr: number;
  isNewProduct?: boolean;
}

export interface Purchase {
  id: string;
  shopId: string;
  idempotencyKey: string;
  supplierName: string;
  invoiceNumber: string;
  items: PurchaseLineItem[];
  totalAmountPkr: number;
  paymentStatus: 'paid' | 'credit' | 'partial';
  status: 'confirmed' | 'draft_po';
  source: 'invoice_scan' | 'agent_text' | 'manual' | 'replenishment_po';
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UdhaarLedgerEntry {
  id: string;
  shopId: string;
  idempotencyKey: string;
  customerId: string;
  customerName: string;
  type: 'credit_given' | 'repayment_received';
  amountPkr: number;
  balanceAfterPkr: number;
  relatedSaleId: string;
  note: string;
  dueDate: string;
  createdAt?: string;
}

export interface AuditLog {
  id: string;
  shopId: string;
  actorUid: string;
  action: string;
  toolName: string;
  entityType: string;
  entityId: string;
  summary: string;
  status: 'success' | 'rejected' | 'pending_confirmation';
  createdAt?: string;
}

export interface DailyClosing {
  id: string;
  shopId: string;
  dateKey: string;
  totalSalesPkr: number;
  cashSalesPkr: number;
  udhaarSalesPkr: number;
  repaymentsCollectedPkr: number;
  totalPurchasesPkr: number;
  estimatedGrossProfitPkr: number;
  outstandingUdhaarTotalPkr: number;
  lowStockCount: number;
  summaryText: string;
  createdAt?: string;
}

export type AgentToolName =
  | 'get_product_stock'
  | 'get_low_stock_products'
  | 'get_customer_balance'
  | 'get_daily_sales'
  | 'generate_business_summary'
  | 'create_sale'
  | 'record_purchase'
  | 'update_inventory'
  | 'create_customer'
  | 'record_customer_credit'
  | 'record_credit_repayment'
  | 'create_purchase_order'
  | 'create_daily_closing';

export interface ToolTraceStep {
  id: string;
  toolName: AgentToolName;
  type: 'read' | 'proposal';
  args: Record<string, unknown>;
  resultSummary: string;
  status: 'executed' | 'awaiting_confirmation' | 'validation_warning' | 'committed' | 'rejected';
}

export interface PendingAgentAction {
  id: string;
  toolName:
    | 'create_sale'
    | 'record_purchase'
    | 'update_inventory'
    | 'create_customer'
    | 'record_customer_credit'
    | 'record_credit_repayment'
    | 'create_purchase_order'
    | 'create_daily_closing';
  title: string;
  description: string;
  warnings: string[];
  idempotencyKey: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'committed' | 'cancelled' | 'error';
  committedRecordId?: string;
  errorMessage?: string;
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ShopSnapshotForAgent {
  profile: ShopProfile;
  products: Product[];
  customers: Customer[];
  recentSales: Sale[];
  recentPurchases: Purchase[];
  recentUdhaar: UdhaarLedgerEntry[];
}

export type AgentIntentDomain =
  | 'sales'
  | 'inventory'
  | 'udhaar'
  | 'purchases'
  | 'analytics'
  | 'general';

export interface AgentChatResponse {
  reply: string;
  languageDetected: string;
  routedIntent?: AgentIntentDomain;
  routedDomains?: AgentIntentDomain[];
  toolTrace: ToolTraceStep[];
  pendingActions: PendingAgentAction[];
}
