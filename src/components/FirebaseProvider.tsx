import React, { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { initializeShopAndSeedIfEmpty } from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setAuthUser, setDataLoading, setProfile } from '../store/slices/authSlice';
import { setInventoryLoading, setInventoryProducts } from '../store/slices/inventorySlice';
import {
  setAuditLogs,
  setCustomers,
  setDailyClosings,
  setPurchases,
  setSales,
  setTransactionsLoading,
  setUdhaarLedger,
} from '../store/slices/transactionsSlice';
import type {
  AuditLog,
  Customer,
  DailyClosing,
  Product,
  Purchase,
  Sale,
  ShopProfile,
  UdhaarLedgerEntry,
} from '../types/domain';

function tsToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return undefined;
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const activeShopId = useAppSelector((s) => s.auth.activeShopId);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        dispatch(
          setAuthUser({
            uid: null,
            email: null,
            photoUrl: null,
            emailVerified: false,
          })
        );
        return;
      }

      dispatch(
        setAuthUser({
          uid: user.uid,
          email: user.email,
          photoUrl: user.photoURL,
          emailVerified: user.emailVerified,
        })
      );

      // Firestore rules require request.auth.token.email_verified == true
      if (!user.emailVerified) {
        return;
      }

      dispatch(setDataLoading(true));
      dispatch(setInventoryLoading(true));
      dispatch(setTransactionsLoading(true));
      try {
        let onboardingMeta:
          | {
              shopName?: string;
              ownerName?: string;
              city?: string;
              languagePreference?: ShopProfile['languagePreference'];
            }
          | undefined;
        try {
          const raw = localStorage.getItem(`dukaandost_onboarding_${user.uid}`);
          if (raw) {
            onboardingMeta = JSON.parse(raw) as {
              shopName?: string;
              ownerName?: string;
              city?: string;
              languagePreference?: ShopProfile['languagePreference'];
            };
          }
          const uiLang = localStorage.getItem('dukaandost_language');
          if (
            !onboardingMeta?.languagePreference &&
            (uiLang === 'urdu' || uiLang === 'roman_urdu' || uiLang === 'english')
          ) {
            onboardingMeta = { ...onboardingMeta, languagePreference: uiLang };
          }
        } catch {
          // Ignore malformed local onboarding cache
        }

        await initializeShopAndSeedIfEmpty(
          user.uid,
          user.displayName || '',
          user.email || '',
          onboardingMeta
        );

        try {
          localStorage.removeItem(`dukaandost_onboarding_${user.uid}`);
        } catch {
          // Ignore storage cleanup error
        }
      } catch (err) {
        console.error('Shop initialization failed:', err);
      } finally {
        dispatch(setDataLoading(false));
      }
    });
    return () => unsub();
  }, [dispatch]);

  useEffect(() => {
    if (!activeShopId) return;
    const shopId = activeShopId;

    const unsubProfile = onSnapshot(
      doc(db, 'shops', shopId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          dispatch(
            setProfile({
              ownerId: d.ownerId,
              shopName: d.shopName,
              ownerName: d.ownerName,
              city: d.city,
              phone: d.phone,
              currency: d.currency,
              languagePreference: d.languagePreference,
              overdueDaysThreshold: Number(d.overdueDaysThreshold || 14),
              lowStockDefaultThreshold: Number(d.lowStockDefaultThreshold || 10),
              createdAt: tsToIso(d.createdAt),
              updatedAt: tsToIso(d.updatedAt),
            } as ShopProfile)
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `shops/${shopId}`)
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'shops', shopId, 'products'), where('shopId', '==', shopId), orderBy('name', 'asc')),
      (snap) => {
        const list: Product[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            name: d.name,
            urduName: d.urduName || '',
            aliases: Array.isArray(d.aliases) ? d.aliases : [],
            category: d.category,
            unit: d.unit,
            stockQty: Number(d.stockQty || 0),
            reorderLevel: Number(d.reorderLevel || 0),
            costPricePkr: Number(d.costPricePkr || 0),
            sellingPricePkr: Number(d.sellingPricePkr || 0),
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          };
        });
        dispatch(setInventoryProducts({ shopId, products: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/products`)
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'shops', shopId, 'customers'), where('shopId', '==', shopId), orderBy('name', 'asc')),
      (snap) => {
        const list: Customer[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            name: d.name,
            phone: d.phone || '',
            notes: d.notes || '',
            outstandingBalancePkr: Number(d.outstandingBalancePkr || 0),
            lastTransactionAt: tsToIso(d.lastTransactionAt),
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          };
        });
        dispatch(setCustomers({ shopId, customers: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/customers`)
    );

    const unsubSales = onSnapshot(
      query(collection(db, 'shops', shopId, 'sales'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: Sale[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            idempotencyKey: d.idempotencyKey,
            receiptNo: d.receiptNo,
            items: Array.isArray(d.items) ? d.items : [],
            totalAmountPkr: Number(d.totalAmountPkr || 0),
            estimatedProfitPkr: Number(d.estimatedProfitPkr || 0),
            paymentMethod: d.paymentMethod,
            paidAmountPkr: Number(d.paidAmountPkr || 0),
            creditAmountPkr: Number(d.creditAmountPkr || 0),
            customerId: d.customerId || '',
            customerName: d.customerName || 'Walk-in Customer',
            source: d.source,
            notes: d.notes || '',
            createdAt: tsToIso(d.createdAt),
          };
        });
        dispatch(setSales({ shopId, sales: list }));
        dispatch(setTransactionsLoading(false));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/sales`)
    );

    const unsubPurchases = onSnapshot(
      query(collection(db, 'shops', shopId, 'purchases'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: Purchase[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            idempotencyKey: d.idempotencyKey,
            supplierName: d.supplierName,
            invoiceNumber: d.invoiceNumber || '',
            items: Array.isArray(d.items) ? d.items : [],
            totalAmountPkr: Number(d.totalAmountPkr || 0),
            paymentStatus: d.paymentStatus,
            status: d.status,
            source: d.source,
            notes: d.notes || '',
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          };
        });
        dispatch(setPurchases({ shopId, purchases: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/purchases`)
    );

    const unsubUdhaar = onSnapshot(
      query(collection(db, 'shops', shopId, 'udhaarLedger'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: UdhaarLedgerEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            idempotencyKey: d.idempotencyKey,
            customerId: d.customerId,
            customerName: d.customerName,
            type: d.type,
            amountPkr: Number(d.amountPkr || 0),
            balanceAfterPkr: Number(d.balanceAfterPkr || 0),
            relatedSaleId: d.relatedSaleId || '',
            note: d.note || '',
            dueDate: d.dueDate || '',
            createdAt: tsToIso(d.createdAt),
          };
        });
        dispatch(setUdhaarLedger({ shopId, entries: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/udhaarLedger`)
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'shops', shopId, 'auditLogs'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: AuditLog[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            actorUid: d.actorUid,
            action: d.action,
            toolName: d.toolName || '',
            entityType: d.entityType,
            entityId: d.entityId,
            summary: d.summary,
            status: d.status,
            createdAt: tsToIso(d.createdAt),
          };
        });
        dispatch(setAuditLogs({ shopId, logs: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/auditLogs`)
    );

    const unsubClosings = onSnapshot(
      query(collection(db, 'shops', shopId, 'dailyClosings'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: DailyClosing[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            shopId: d.shopId,
            dateKey: d.dateKey,
            totalSalesPkr: Number(d.totalSalesPkr || 0),
            cashSalesPkr: Number(d.cashSalesPkr || 0),
            udhaarSalesPkr: Number(d.udhaarSalesPkr || 0),
            repaymentsCollectedPkr: Number(d.repaymentsCollectedPkr || 0),
            totalPurchasesPkr: Number(d.totalPurchasesPkr || 0),
            estimatedGrossProfitPkr: Number(d.estimatedGrossProfitPkr || 0),
            outstandingUdhaarTotalPkr: Number(d.outstandingUdhaarTotalPkr || 0),
            lowStockCount: Number(d.lowStockCount || 0),
            summaryText: d.summaryText,
            createdAt: tsToIso(d.createdAt),
          };
        });
        dispatch(setDailyClosings({ shopId, closings: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/dailyClosings`)
    );

    return () => {
      unsubProfile();
      unsubProducts();
      unsubCustomers();
      unsubSales();
      unsubPurchases();
      unsubUdhaar();
      unsubLogs();
      unsubClosings();
    };
  }, [activeShopId, dispatch]);

  return <>{children}</>;
};
