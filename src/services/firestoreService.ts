import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Customer,
  PendingAgentAction,
  Product,
  ProductUnit,
  Purchase,
  Sale,
  ShopProfile,
} from '../types/domain';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function getPakistanDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatPkr(amount: number): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs ${num.toLocaleString('en-PK')}`;
}

export function formatPktTime(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Just now';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export interface ShopOnboardingMeta {
  shopName?: string;
  ownerName?: string;
  city?: string;
  languagePreference?: ShopProfile['languagePreference'];
}

export async function initializeShopAndSeedIfEmpty(
  uid: string,
  ownerName: string,
  email: string,
  shopMeta?: ShopOnboardingMeta
): Promise<void> {
  const shopRef = doc(db, 'shops', uid);
  let shopExists = false;
  try {
    const snap = await getDoc(shopRef);
    shopExists = snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `shops/${uid}`);
  }

  if (!shopExists) {
    const fallbackName = email.split('@')[0] || 'Bismillah';
    const resolvedOwner = (shopMeta?.ownerName?.trim() || ownerName.trim() || fallbackName).slice(0, 80);
    const resolvedShopName = (
      shopMeta?.shopName?.trim() || `${resolvedOwner.slice(0, 40)} Kiryana Store`
    ).slice(0, 80);
    const resolvedCity = (shopMeta?.city?.trim() || 'Lahore').slice(0, 50);
    const resolvedLang =
      shopMeta?.languagePreference === 'urdu' ||
      shopMeta?.languagePreference === 'english' ||
      shopMeta?.languagePreference === 'roman_urdu'
        ? shopMeta.languagePreference
        : ('roman_urdu' as const);

    const defaultProfile = {
      ownerId: uid,
      shopName: resolvedShopName,
      ownerName: resolvedOwner,
      city: resolvedCity,
      phone: '0300-0000000',
      currency: 'PKR' as const,
      languagePreference: resolvedLang,
      overdueDaysThreshold: 14,
      lowStockDefaultThreshold: 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(shopRef, defaultProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shops/${uid}`);
    }
  }

  // Seed authentic starter Pakistani kiryana inventory & customers ONLY if catalog is empty
  const productsCol = collection(db, 'shops', uid, 'products');
  let existingProductsCount = 0;
  try {
    const snap = await getDocs(query(productsCol, where('shopId', '==', uid)));
    existingProductsCount = snap.size;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `shops/${uid}/products`);
  }

  if (existingProductsCount === 0) {
    const batch = writeBatch(db);
    const starterProducts: Array<{
      id: string;
      name: string;
      urduName: string;
      aliases: string[];
      category: string;
      unit: ProductUnit;
      stockQty: number;
      reorderLevel: number;
      costPricePkr: number;
      sellingPricePkr: number;
    }> = [
      {
        id: 'prod_sugar_white',
        name: 'Sugar (White)',
        urduName: 'چینی',
        aliases: ['cheeni', 'chini', 'sugar', 'kand'],
        category: 'Staples',
        unit: 'kg',
        stockQty: 45,
        reorderLevel: 15,
        costPricePkr: 145,
        sellingPricePkr: 165,
      },
      {
        id: 'prod_basmati_rice',
        name: 'Basmati Rice (Super Kernel)',
        urduName: 'باسمتی چاول',
        aliases: ['chawal', 'rice', 'basmati'],
        category: 'Grains',
        unit: 'kg',
        stockQty: 32,
        reorderLevel: 10,
        costPricePkr: 260,
        sellingPricePkr: 310,
      },
      {
        id: 'prod_cooking_oil_1l',
        name: 'Habib Cooking Oil (1L)',
        urduName: 'حبیب کوکنگ آئل',
        aliases: ['oil', 'tail', 'cooking oil', 'habib'],
        category: 'Cooking Oil',
        unit: 'litre',
        stockQty: 8,
        reorderLevel: 12,
        costPricePkr: 540,
        sellingPricePkr: 590,
      },
      {
        id: 'prod_tapal_tea',
        name: 'Tapal Danedar Tea (450g)',
        urduName: 'ٹپال دانے دار چائے',
        aliases: ['chai', 'patti', 'tapal', 'tea'],
        category: 'Beverages',
        unit: 'pack',
        stockQty: 6,
        reorderLevel: 10,
        costPricePkr: 400,
        sellingPricePkr: 460,
      },
      {
        id: 'prod_chakki_atta',
        name: 'Chakki Atta (10kg Bag)',
        urduName: 'چکی آٹا',
        aliases: ['atta', 'aata', 'flour'],
        category: 'Staples',
        unit: 'bag',
        stockQty: 14,
        reorderLevel: 8,
        costPricePkr: 1180,
        sellingPricePkr: 1320,
      },
      {
        id: 'prod_daal_masoor',
        name: 'Daal Masoor',
        urduName: 'دال مسور',
        aliases: ['daal', 'masoor', 'lentils'],
        category: 'Pulses',
        unit: 'kg',
        stockQty: 18,
        reorderLevel: 8,
        costPricePkr: 280,
        sellingPricePkr: 330,
      },
      {
        id: 'prod_olpers_milk',
        name: 'Olpers Milk (1L Pack)',
        urduName: 'اولپرز دودھ',
        aliases: ['doodh', 'milk', 'olpers'],
        category: 'Dairy',
        unit: 'pack',
        stockQty: 22,
        reorderLevel: 12,
        costPricePkr: 285,
        sellingPricePkr: 320,
      },
      {
        id: 'prod_national_salt',
        name: 'National Iodized Salt (800g)',
        urduName: 'نیشنل نمک',
        aliases: ['namak', 'salt'],
        category: 'Spices',
        unit: 'pack',
        stockQty: 5,
        reorderLevel: 10,
        costPricePkr: 55,
        sellingPricePkr: 70,
      },
    ];

    for (const item of starterProducts) {
      batch.set(doc(db, 'shops', uid, 'products', item.id), {
        shopId: uid,
        name: item.name,
        urduName: item.urduName,
        aliases: item.aliases,
        category: item.category,
        unit: item.unit,
        stockQty: item.stockQty,
        reorderLevel: item.reorderLevel,
        costPricePkr: item.costPricePkr,
        sellingPricePkr: item.sellingPricePkr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const starterCustomers = [
      {
        id: 'cust_ali_raza',
        name: 'Ali Raza',
        phone: '0301-4582190',
        notes: 'Mohalla Masjid street, regular monthly grocery',
        outstandingBalancePkr: 3500,
      },
      {
        id: 'cust_tariq_mahmood',
        name: 'Tariq Mahmood',
        phone: '0321-8894120',
        notes: 'Near Bakery Chowk',
        outstandingBalancePkr: 1450,
      },
      {
        id: 'cust_bilal_khan',
        name: 'Bilal Khan',
        phone: '0333-9120445',
        notes: 'Tea stall owner',
        outstandingBalancePkr: 0,
      },
    ];

    for (const c of starterCustomers) {
      batch.set(doc(db, 'shops', uid, 'customers', c.id), {
        shopId: uid,
        name: c.name,
        phone: c.phone,
        notes: c.notes,
        outstandingBalancePkr: c.outstandingBalancePkr,
        lastTransactionAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'shops', uid, 'auditLogs', `seed_${Date.now()}`), {
      shopId: uid,
      actorUid: uid,
      action: 'shop_initialized',
      toolName: 'system_init',
      entityType: 'shop',
      entityId: uid,
      summary: 'Initialized kiryana catalog (8 items) and customer udhaar directory (3 customers).',
      status: 'success',
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/seed`);
    }
  }
}

export async function updateShopProfile(
  uid: string,
  updates: Partial<
    Pick<
      ShopProfile,
      'shopName' | 'ownerName' | 'city' | 'phone' | 'languagePreference' | 'overdueDaysThreshold' | 'lowStockDefaultThreshold'
    >
  >
): Promise<void> {
  const path = `shops/${uid}`;
  try {
    await updateDoc(doc(db, 'shops', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertProduct(
  uid: string,
  product: Omit<Product, 'shopId' | 'createdAt' | 'updatedAt'> & { isNew?: boolean }
): Promise<string> {
  const id = sanitizeId(product.id || `prod_${Date.now()}`);
  const ref = doc(db, 'shops', uid, 'products', id);
  const path = `shops/${uid}/products/${id}`;
  const cleanAliases = (product.aliases || [])
    .map((a) => a.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        shopId: uid,
        name: product.name.trim().slice(0, 100),
        urduName: (product.urduName || '').trim().slice(0, 100),
        aliases: cleanAliases,
        category: product.category.trim().slice(0, 40) || 'General',
        unit: product.unit,
        stockQty: Math.max(0, Number(product.stockQty) || 0),
        reorderLevel: Math.max(0, Number(product.reorderLevel) || 5),
        costPricePkr: Math.max(0, Number(product.costPricePkr) || 0),
        sellingPricePkr: Math.max(0, Number(product.sellingPricePkr) || 0),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: product.name.trim().slice(0, 100),
        urduName: (product.urduName || '').trim().slice(0, 100),
        aliases: cleanAliases,
        category: product.category.trim().slice(0, 40) || 'General',
        unit: product.unit,
        stockQty: Math.max(0, Number(product.stockQty) || 0),
        reorderLevel: Math.max(0, Number(product.reorderLevel) || 5),
        costPricePkr: Math.max(0, Number(product.costPricePkr) || 0),
        sellingPricePkr: Math.max(0, Number(product.sellingPricePkr) || 0),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeProduct(uid: string, productId: string): Promise<void> {
  const path = `shops/${uid}/products/${productId}`;
  try {
    await deleteDoc(doc(db, 'shops', uid, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function addCustomerManual(
  uid: string,
  input: { name: string; phone: string; notes: string }
): Promise<string> {
  const id = sanitizeId(`cust_${input.name.toLowerCase()}_${Date.now().toString().slice(-4)}`);
  const path = `shops/${uid}/customers/${id}`;
  try {
    await setDoc(doc(db, 'shops', uid, 'customers', id), {
      shopId: uid,
      name: input.name.trim().slice(0, 80),
      phone: input.phone.trim().slice(0, 20),
      notes: input.notes.trim().slice(0, 200),
      outstandingBalancePkr: 0,
      lastTransactionAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function confirmDraftPurchaseOrder(
  uid: string,
  purchase: Purchase
): Promise<void> {
  const purchaseRef = doc(db, 'shops', uid, 'purchases', purchase.id);
  const logId = sanitizeId(`log_po_confirm_${purchase.id}`);
  try {
    await runTransaction(db, async (tx) => {
      const pSnap = await tx.get(purchaseRef);
      if (!pSnap.exists()) throw new Error('Purchase order not found.');
      const prodSnaps = await Promise.all(
        purchase.items
          .filter((i) => i.productId)
          .map((i) => tx.get(doc(db, 'shops', uid, 'products', i.productId)))
      );

      tx.update(purchaseRef, {
        status: 'confirmed',
        paymentStatus: 'paid',
        updatedAt: serverTimestamp(),
      });

      purchase.items
        .filter((i) => i.productId)
        .forEach((item, idx) => {
          const snap = prodSnaps[idx];
          if (snap && snap.exists()) {
            const prevQty = Number(snap.data().stockQty || 0);
            tx.update(snap.ref, {
              stockQty: prevQty + Number(item.quantity || 0),
              updatedAt: serverTimestamp(),
            });
          }
        });

      tx.set(doc(db, 'shops', uid, 'auditLogs', logId), {
        shopId: uid,
        actorUid: uid,
        action: 'confirm_purchase_order',
        toolName: 'create_purchase_order',
        entityType: 'purchase',
        entityId: purchase.id,
        summary: `Confirmed PO from ${purchase.supplierName} (Rs ${purchase.totalAmountPkr.toLocaleString()}) and updated stock.`,
        status: 'success',
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/purchases/${purchase.id}`);
  }
}

export async function commitAgentAction(
  uid: string,
  action: PendingAgentAction,
  customers: Customer[]
): Promise<{ recordId: string; summary: string }> {
  const keyId = sanitizeId(action.idempotencyKey);

  if (action.toolName === 'create_sale') {
    const payload = action.payload as {
      items: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unit: ProductUnit;
        unitPricePkr: number;
        costPricePkr: number;
        lineTotalPkr: number;
      }>;
      totalAmountPkr: number;
      estimatedProfitPkr: number;
      paymentMethod: Sale['paymentMethod'];
      paidAmountPkr: number;
      creditAmountPkr: number;
      customerId: string;
      customerName: string;
      notes: string;
    };

    if (!payload.items || payload.items.length === 0) {
      throw new Error('Cannot commit sale with no matched items.');
    }

    let resolvedCustomerId = payload.customerId;
    if ((payload.creditAmountPkr > 0 || payload.paymentMethod === 'udhaar' || payload.paymentMethod === 'split') && !resolvedCustomerId) {
      const existing = customers.find(
        (c) => c.name.trim().toLowerCase() === payload.customerName.trim().toLowerCase()
      );
      if (existing) {
        resolvedCustomerId = existing.id;
      } else {
        resolvedCustomerId = await addCustomerManual(uid, {
          name: payload.customerName || 'Walk-in Credit Customer',
          phone: '',
          notes: 'Created automatically during udhaar sale',
        });
      }
    }

    const saleId = sanitizeId(`sale_${keyId}`);
    const saleRef = doc(db, 'shops', uid, 'sales', saleId);
    const receiptNo = `DS-${Date.now().toString().slice(-6)}`;

    try {
      await runTransaction(db, async (tx) => {
        const existingSale = await tx.get(saleRef);
        if (existingSale.exists()) {
          throw new Error('Duplicate sale prevented (already committed).');
        }
        const prodSnaps = await Promise.all(
          payload.items.map((item) => tx.get(doc(db, 'shops', uid, 'products', item.productId)))
        );
        let custSnap = null;
        if (resolvedCustomerId && payload.creditAmountPkr > 0) {
          custSnap = await tx.get(doc(db, 'shops', uid, 'customers', resolvedCustomerId));
        }

        // Validate all product stock levels before writing
        for (let i = 0; i < payload.items.length; i++) {
          const snap = prodSnaps[i];
          const item = payload.items[i];
          if (!snap.exists()) {
            throw new Error(`Product "${item.productName}" no longer exists.`);
          }
          const avail = Number(snap.data().stockQty || 0);
          if (avail < item.quantity) {
            throw new Error(`Insufficient stock for "${item.productName}": ${avail} ${item.unit} available.`);
          }
        }

        // Decrement product stock
        for (let i = 0; i < payload.items.length; i++) {
          const snap = prodSnaps[i];
          const item = payload.items[i];
          const avail = Number(snap.data()?.stockQty || 0);
          tx.update(snap.ref, {
            stockQty: Number((avail - item.quantity).toFixed(3)),
            updatedAt: serverTimestamp(),
          });
        }

        // Create sale document
        tx.set(saleRef, {
          shopId: uid,
          idempotencyKey: action.idempotencyKey,
          receiptNo,
          items: payload.items.map((i) => ({
            productId: i.productId,
            productName: i.productName,
            quantity: i.quantity,
            unit: i.unit,
            unitPricePkr: i.unitPricePkr,
            costPricePkr: i.costPricePkr,
            lineTotalPkr: i.lineTotalPkr,
          })),
          totalAmountPkr: payload.totalAmountPkr,
          estimatedProfitPkr: payload.estimatedProfitPkr,
          paymentMethod: payload.paymentMethod,
          paidAmountPkr: payload.paidAmountPkr,
          creditAmountPkr: payload.creditAmountPkr,
          customerId: resolvedCustomerId || '',
          customerName: (payload.customerName || 'Walk-in Customer').slice(0, 80),
          source: 'agent_text',
          notes: (payload.notes || '').slice(0, 200),
          createdAt: serverTimestamp(),
        });

        // Update customer udhaar balance & append ledger entry if credit > 0
        if (resolvedCustomerId && payload.creditAmountPkr > 0 && custSnap?.exists()) {
          const prevBal = Number(custSnap.data().outstandingBalancePkr || 0);
          const nextBal = prevBal + payload.creditAmountPkr;
          tx.update(custSnap.ref, {
            outstandingBalancePkr: nextBal,
            lastTransactionAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          tx.set(doc(db, 'shops', uid, 'udhaarLedger', sanitizeId(`udh_${saleId}`)), {
            shopId: uid,
            idempotencyKey: `${action.idempotencyKey}_udhaar`,
            customerId: resolvedCustomerId,
            customerName: (payload.customerName || custSnap.data().name).slice(0, 80),
            type: 'credit_given',
            amountPkr: payload.creditAmountPkr,
            balanceAfterPkr: nextBal,
            relatedSaleId: saleId,
            note: `Sale #${receiptNo}`,
            dueDate: '',
            createdAt: serverTimestamp(),
          });
        }

        tx.set(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_${saleId}`)), {
          shopId: uid,
          actorUid: uid,
          action: 'create_sale',
          toolName: 'create_sale',
          entityType: 'sale',
          entityId: saleId,
          summary: `Recorded sale #${receiptNo} for ${formatPkr(payload.totalAmountPkr)} (${payload.paymentMethod}).`,
          status: 'success',
          createdAt: serverTimestamp(),
        });
      });
      return { recordId: saleId, summary: `Receipt #${receiptNo} saved (${formatPkr(payload.totalAmountPkr)})` };
    } catch (err) {
      if (err instanceof Error && (err.message.includes('Insufficient stock') || err.message.includes('Duplicate'))) {
        throw err;
      }
      handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/sales/${saleId}`);
    }
  }

  if (action.toolName === 'record_purchase') {
    const payload = action.payload as {
      supplierName: string;
      invoiceNumber: string;
      items: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unit: ProductUnit;
        unitCostPkr: number;
        sellingPricePkr: number;
        lineTotalPkr: number;
        isNewProduct?: boolean;
      }>;
      totalAmountPkr: number;
      paymentStatus: 'paid' | 'credit' | 'partial';
      notes: string;
    };

    const purchaseId = sanitizeId(`pur_${keyId}`);
    const purchaseRef = doc(db, 'shops', uid, 'purchases', purchaseId);

    // Ensure new products get valid IDs
    const preparedItems = payload.items.map((item, idx) => ({
      ...item,
      resolvedProductId: item.productId
        ? item.productId
        : sanitizeId(`prod_${item.productName.toLowerCase().slice(0, 24)}_${Date.now().toString().slice(-4)}_${idx}`),
    }));

    try {
      await runTransaction(db, async (tx) => {
        const existingPur = await tx.get(purchaseRef);
        if (existingPur.exists()) {
          throw new Error('Duplicate invoice purchase prevented.');
        }
        const prodSnaps = await Promise.all(
          preparedItems.map((i) => tx.get(doc(db, 'shops', uid, 'products', i.resolvedProductId)))
        );

        preparedItems.forEach((item, idx) => {
          const snap = prodSnaps[idx];
          if (snap.exists()) {
            const prevQty = Number(snap.data().stockQty || 0);
            tx.update(snap.ref, {
              stockQty: Number((prevQty + item.quantity).toFixed(3)),
              costPricePkr: item.unitCostPkr > 0 ? item.unitCostPkr : Number(snap.data().costPricePkr || 0),
              sellingPricePkr:
                item.sellingPricePkr > 0 ? item.sellingPricePkr : Number(snap.data().sellingPricePkr || 0),
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(snap.ref, {
              shopId: uid,
              name: item.productName.slice(0, 100),
              urduName: '',
              aliases: [item.productName.toLowerCase().slice(0, 40)],
              category: 'Wholesale Restock',
              unit: item.unit,
              stockQty: Math.max(0, item.quantity),
              reorderLevel: 5,
              costPricePkr: Math.max(0, item.unitCostPkr),
              sellingPricePkr: Math.max(0, item.sellingPricePkr),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        tx.set(purchaseRef, {
          shopId: uid,
          idempotencyKey: action.idempotencyKey,
          supplierName: payload.supplierName.slice(0, 100),
          invoiceNumber: (payload.invoiceNumber || '').slice(0, 40),
          items: preparedItems.map((i) => ({
            productId: i.resolvedProductId,
            productName: i.productName,
            quantity: i.quantity,
            unit: i.unit,
            unitCostPkr: i.unitCostPkr,
            sellingPricePkr: i.sellingPricePkr,
            lineTotalPkr: i.lineTotalPkr,
          })),
          totalAmountPkr: payload.totalAmountPkr,
          paymentStatus: payload.paymentStatus,
          status: 'confirmed',
          source: 'invoice_scan',
          notes: (payload.notes || '').slice(0, 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_${purchaseId}`)), {
          shopId: uid,
          actorUid: uid,
          action: 'record_purchase',
          toolName: 'record_purchase',
          entityType: 'purchase',
          entityId: purchaseId,
          summary: `Recorded purchase from ${payload.supplierName} (${formatPkr(payload.totalAmountPkr)}) and updated ${preparedItems.length} stock items.`,
          status: 'success',
          createdAt: serverTimestamp(),
        });
      });
      return { recordId: purchaseId, summary: `Purchase saved & ${preparedItems.length} stock items updated` };
    } catch (err) {
      if (err instanceof Error && err.message.includes('Duplicate')) throw err;
      handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/purchases/${purchaseId}`);
    }
  }

  if (action.toolName === 'update_inventory') {
    const payload = action.payload as {
      productId: string;
      productName: string;
      newQty: number;
      unit: string;
      reason: string;
    };
    if (!payload.productId) {
      throw new Error(`Product "${payload.productName}" not found.`);
    }
    const prodRef = doc(db, 'shops', uid, 'products', payload.productId);
    const logId = sanitizeId(`log_inv_${keyId}`);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(prodRef);
        if (!snap.exists()) throw new Error('Product does not exist.');
        tx.update(prodRef, {
          stockQty: Math.max(0, payload.newQty),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'shops', uid, 'auditLogs', logId), {
          shopId: uid,
          actorUid: uid,
          action: 'update_inventory',
          toolName: 'update_inventory',
          entityType: 'product',
          entityId: payload.productId,
          summary: `Updated ${payload.productName} stock to ${payload.newQty} ${payload.unit} (${payload.reason}).`,
          status: 'success',
          createdAt: serverTimestamp(),
        });
      });
      return { recordId: payload.productId, summary: `${payload.productName} stock set to ${payload.newQty} ${payload.unit}` };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${uid}/products/${payload.productId}`);
    }
  }

  if (action.toolName === 'create_customer') {
    const payload = action.payload as { name: string; phone: string; notes: string };
    const custId = await addCustomerManual(uid, payload);
    try {
      await setDoc(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_cust_${keyId}`)), {
        shopId: uid,
        actorUid: uid,
        action: 'create_customer',
        toolName: 'create_customer',
        entityType: 'customer',
        entityId: custId,
        summary: `Added customer ${payload.name} to udhaar directory.`,
        status: 'success',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shops/${uid}/auditLogs`);
    }
    return { recordId: custId, summary: `Customer "${payload.name}" created` };
  }

  if (action.toolName === 'record_customer_credit' || action.toolName === 'record_credit_repayment') {
    const payload = action.payload as {
      customerId: string;
      customerName: string;
      amountPkr: number;
      dueDate: string;
      note: string;
    };
    const isRepay = action.toolName === 'record_credit_repayment';
    let custId = payload.customerId;
    if (!custId) {
      const match = customers.find((c) => c.name.toLowerCase() === payload.customerName.toLowerCase());
      if (match) {
        custId = match.id;
      } else if (!isRepay) {
        custId = await addCustomerManual(uid, { name: payload.customerName, phone: '', notes: '' });
      } else {
        throw new Error(`Customer "${payload.customerName}" not found.`);
      }
    }

    const entryId = sanitizeId(`udh_${keyId}`);
    const entryRef = doc(db, 'shops', uid, 'udhaarLedger', entryId);
    const custRef = doc(db, 'shops', uid, 'customers', custId);

    try {
      let nextBal = 0;
      await runTransaction(db, async (tx) => {
        const existingEntry = await tx.get(entryRef);
        if (existingEntry.exists()) throw new Error('Duplicate udhaar entry prevented.');
        const custSnap = await tx.get(custRef);
        if (!custSnap.exists()) throw new Error('Customer record not found.');
        const prevBal = Number(custSnap.data().outstandingBalancePkr || 0);
        nextBal = isRepay
          ? Math.max(0, prevBal - payload.amountPkr)
          : prevBal + payload.amountPkr;

        tx.update(custRef, {
          outstandingBalancePkr: nextBal,
          lastTransactionAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(entryRef, {
          shopId: uid,
          idempotencyKey: action.idempotencyKey,
          customerId: custId,
          customerName: String(custSnap.data().name || payload.customerName).slice(0, 80),
          type: isRepay ? 'repayment_received' : 'credit_given',
          amountPkr: Math.max(1, payload.amountPkr),
          balanceAfterPkr: nextBal,
          relatedSaleId: '',
          note: (payload.note || '').slice(0, 200),
          dueDate: (payload.dueDate || '').slice(0, 20),
          createdAt: serverTimestamp(),
        });

        tx.set(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_${entryId}`)), {
          shopId: uid,
          actorUid: uid,
          action: action.toolName,
          toolName: action.toolName,
          entityType: 'udhaarLedger',
          entityId: entryId,
          summary: `${isRepay ? 'Repayment' : 'Credit'} of ${formatPkr(payload.amountPkr)} for ${payload.customerName}. New balance: ${formatPkr(nextBal)}.`,
          status: 'success',
          createdAt: serverTimestamp(),
        });
      });
      return { recordId: entryId, summary: `Updated ${payload.customerName} balance to ${formatPkr(nextBal)}` };
    } catch (err) {
      if (err instanceof Error && err.message.includes('Duplicate')) throw err;
      handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/udhaarLedger/${entryId}`);
    }
  }

  if (action.toolName === 'create_purchase_order') {
    const payload = action.payload as {
      supplierName: string;
      items: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unit: ProductUnit;
        unitCostPkr: number;
        sellingPricePkr: number;
        lineTotalPkr: number;
      }>;
      totalAmountPkr: number;
      notes: string;
    };
    const poId = sanitizeId(`po_${keyId}`);
    try {
      await runTransaction(db, async (tx) => {
        const poRef = doc(db, 'shops', uid, 'purchases', poId);
        const snap = await tx.get(poRef);
        if (snap.exists()) throw new Error('Duplicate PO prevented.');
        tx.set(poRef, {
          shopId: uid,
          idempotencyKey: action.idempotencyKey,
          supplierName: payload.supplierName.slice(0, 100),
          invoiceNumber: `PO-${Date.now().toString().slice(-5)}`,
          items: payload.items,
          totalAmountPkr: payload.totalAmountPkr,
          paymentStatus: 'credit',
          status: 'draft_po',
          source: 'replenishment_po',
          notes: (payload.notes || '').slice(0, 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_${poId}`)), {
          shopId: uid,
          actorUid: uid,
          action: 'create_purchase_order',
          toolName: 'create_purchase_order',
          entityType: 'purchase',
          entityId: poId,
          summary: `Created draft Purchase Order for ${payload.supplierName} (${formatPkr(payload.totalAmountPkr)}).`,
          status: 'success',
          createdAt: serverTimestamp(),
        });
      });
      return { recordId: poId, summary: `Draft PO created for ${payload.supplierName}` };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/purchases/${poId}`);
    }
  }

  // create_daily_closing
  const payload = action.payload as {
    dateKey: string;
    totalSalesPkr: number;
    cashSalesPkr: number;
    udhaarSalesPkr: number;
    repaymentsCollectedPkr: number;
    totalPurchasesPkr: number;
    estimatedGrossProfitPkr: number;
    outstandingUdhaarTotalPkr: number;
    lowStockCount: number;
    notes: string;
  };
  const closingId = sanitizeId(`close_${payload.dateKey}_${Date.now().toString().slice(-5)}`);
  const summaryText = `Closing for ${payload.dateKey}: Total Sales ${formatPkr(payload.totalSalesPkr)} (Cash ${formatPkr(payload.cashSalesPkr)}, Udhaar ${formatPkr(payload.udhaarSalesPkr)}), Repayments Collected ${formatPkr(payload.repaymentsCollectedPkr)}, Purchases ${formatPkr(payload.totalPurchasesPkr)}, Est. Gross Profit ${formatPkr(payload.estimatedGrossProfitPkr)}, Total Outstanding Udhaar ${formatPkr(payload.outstandingUdhaarTotalPkr)}, Low-Stock Alerts: ${payload.lowStockCount}. ${payload.notes || ''}`.slice(0, 1950);

  try {
    await runTransaction(db, async (tx) => {
      tx.set(doc(db, 'shops', uid, 'dailyClosings', closingId), {
        shopId: uid,
        dateKey: payload.dateKey,
        totalSalesPkr: payload.totalSalesPkr,
        cashSalesPkr: payload.cashSalesPkr,
        udhaarSalesPkr: payload.udhaarSalesPkr,
        repaymentsCollectedPkr: payload.repaymentsCollectedPkr,
        totalPurchasesPkr: payload.totalPurchasesPkr,
        estimatedGrossProfitPkr: payload.estimatedGrossProfitPkr,
        outstandingUdhaarTotalPkr: payload.outstandingUdhaarTotalPkr,
        lowStockCount: payload.lowStockCount,
        summaryText,
        createdAt: serverTimestamp(),
      });
      tx.set(doc(db, 'shops', uid, 'auditLogs', sanitizeId(`log_${closingId}`)), {
        shopId: uid,
        actorUid: uid,
        action: 'create_daily_closing',
        toolName: 'create_daily_closing',
        entityType: 'dailyClosing',
        entityId: closingId,
        summary: `Completed Daily Closing for ${payload.dateKey}: Sales ${formatPkr(payload.totalSalesPkr)}.`,
        status: 'success',
        createdAt: serverTimestamp(),
      });
    });
    return { recordId: closingId, summary: `Daily closing saved for ${payload.dateKey}` };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${uid}/dailyClosings/${closingId}`);
  }
}

export async function commitManualSale(
  uid: string,
  input: {
    items: Array<{ product: Product; quantity: number }>;
    paymentMethod: Sale['paymentMethod'];
    customer?: Customer;
    paidAmountPkr?: number;
    notes?: string;
  },
  customers: Customer[]
): Promise<{ recordId: string; summary: string }> {
  const lineItems = input.items.map(({ product, quantity }) => ({
    productId: product.id,
    productName: product.name,
    quantity,
    unit: product.unit,
    unitPricePkr: product.sellingPricePkr,
    costPricePkr: product.costPricePkr,
    lineTotalPkr: Math.round(product.sellingPricePkr * quantity),
  }));
  const totalAmountPkr = lineItems.reduce((s, i) => s + i.lineTotalPkr, 0);
  const estimatedProfitPkr = lineItems.reduce(
    (s, i) => s + Math.round((i.unitPricePkr - i.costPricePkr) * i.quantity),
    0
  );
  const paidAmountPkr =
    input.paymentMethod === 'udhaar'
      ? 0
      : input.paymentMethod === 'split'
      ? Math.min(totalAmountPkr, Math.max(0, input.paidAmountPkr || 0))
      : totalAmountPkr;
  const creditAmountPkr = Math.max(0, totalAmountPkr - paidAmountPkr);

  const syntheticAction: PendingAgentAction = {
    id: `manual_${Date.now()}`,
    toolName: 'create_sale',
    title: 'Manual Sale',
    description: '',
    warnings: [],
    idempotencyKey: `manual_sale_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status: 'pending',
    payload: {
      items: lineItems,
      totalAmountPkr,
      estimatedProfitPkr,
      paymentMethod: input.paymentMethod,
      paidAmountPkr,
      creditAmountPkr,
      customerId: input.customer?.id || '',
      customerName: input.customer?.name || 'Walk-in Customer',
      notes: input.notes || 'Recorded via POS',
    },
  };
  return commitAgentAction(uid, syntheticAction, customers);
}
