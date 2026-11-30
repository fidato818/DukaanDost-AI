import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { Product } from '../../types/domain';
import type { RootState } from '../index';
import { clearAuthState, setAuthUser } from './authSlice';

export interface InventoryState {
  shopId: string | null;
  products: Product[];
  loading: boolean;
  analyzingLowStock: boolean;
  analysisSummary: string | null;
  analysisError: string | null;
  error: string | null;
}

const initialState: InventoryState = {
  shopId: null,
  products: [],
  loading: false,
  analyzingLowStock: false,
  analysisSummary: null,
  analysisError: null,
  error: null,
};

export const analyzeLowStockAndCreatePurchase = createAsyncThunk<
  { purchaseId: string; summary: string; itemCount: number },
  void,
  { state: RootState; rejectValue: string }
>('inventory/analyzeLowStockAndCreatePurchase', async (_, { getState, rejectWithValue }) => {
  const state = getState();
  const uid = state.auth.uid;
  if (!uid) {
    return rejectWithValue('User not authenticated.');
  }
  const products = state.inventory.products;
  const sales = state.transactions.sales;

  // 1. Calculate sales velocity per product
  const salesQtyMap = new Map<string, number>();
  for (const s of sales) {
    for (const item of s.items || []) {
      salesQtyMap.set(
        item.productId,
        (salesQtyMap.get(item.productId) || 0) + Number(item.quantity || 0)
      );
    }
  }

  // 2. Identify low stock items or high velocity items
  const lowStockItems = products.filter(
    (p) => p.stockQty <= p.reorderLevel || (salesQtyMap.get(p.id) || 0) >= p.stockQty
  );

  if (lowStockItems.length === 0) {
    // Fallback: pick top 3 lowest stock items
    const sorted = [...products].sort((a, b) => a.stockQty - b.stockQty);
    lowStockItems.push(...sorted.slice(0, 3));
  }

  if (lowStockItems.length === 0) {
    return rejectWithValue('No inventory products available for velocity analysis.');
  }

  const supplierName = 'Abid Brothers Wholesale';
  const poId = `po_auto_${Date.now()}`;
  const poItems = lowStockItems.map((p) => {
    const soldQty = salesQtyMap.get(p.id) || 2;
    const recommendedQty = Math.max(p.reorderLevel * 2 - p.stockQty, soldQty * 2, 10);
    const unitCost = p.costPricePkr || 100;
    return {
      productId: p.id,
      productName: p.name,
      quantity: Math.ceil(recommendedQty),
      unit: p.unit,
      unitCostPkr: unitCost,
      sellingPricePkr: p.sellingPricePkr,
      lineTotalPkr: Math.round(Math.ceil(recommendedQty) * unitCost),
    };
  });

  const totalAmountPkr = poItems.reduce((sum, i) => sum + i.lineTotalPkr, 0);

  try {
    const poRef = doc(db, 'shops', uid, 'purchases', poId);
    await setDoc(poRef, {
      shopId: uid,
      idempotencyKey: `auto_po_${Date.now()}`,
      supplierName,
      invoiceNumber: `AUTO-${Date.now().toString().slice(-5)}`,
      items: poItems,
      totalAmountPkr,
      paymentStatus: 'credit',
      status: 'draft_po',
      source: 'ai_velocity_analysis',
      notes: 'AI Agent automatic low-stock sales velocity analysis & replenishment task.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      purchaseId: poId,
      summary: `AI analyzed sales velocity & created Pending Purchase task for ${supplierName} (${poItems.length} items, Rs ${totalAmountPkr.toLocaleString()}).`,
      itemCount: poItems.length,
    };
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to create pending purchase task.');
  }
});

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    setInventoryProducts(
      state,
      action: PayloadAction<{ shopId: string; products: Product[] }>
    ) {
      const { shopId, products } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.products = products.filter((p) => p.shopId === shopId);
      state.loading = false;
      state.error = null;
    },
    upsertInventoryProduct(state, action: PayloadAction<Product>) {
      const product = action.payload;
      if (!state.shopId || product.shopId !== state.shopId) return;
      const idx = state.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        state.products[idx] = product;
      } else {
        state.products.push(product);
      }
    },
    removeInventoryProduct(
      state,
      action: PayloadAction<{ shopId: string; productId: string }>
    ) {
      if (!state.shopId || action.payload.shopId !== state.shopId) return;
      state.products = state.products.filter(
        (p) => p.id !== action.payload.productId
      );
    },
    setInventoryLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setInventoryError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
    clearAnalysisNotice(state) {
      state.analysisSummary = null;
      state.analysisError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(setAuthUser, (state, action) => {
        if (!action.payload.uid || action.payload.uid !== state.shopId) {
          state.shopId = action.payload.uid;
          state.products = [];
          state.error = null;
          state.analysisSummary = null;
          state.analysisError = null;
        }
      })
      .addCase(clearAuthState, (state) => {
        state.shopId = null;
        state.products = [];
        state.loading = false;
        state.analyzingLowStock = false;
        state.analysisSummary = null;
        state.analysisError = null;
      })
      .addCase(analyzeLowStockAndCreatePurchase.pending, (state) => {
        state.analyzingLowStock = true;
        state.analysisSummary = null;
        state.analysisError = null;
      })
      .addCase(analyzeLowStockAndCreatePurchase.fulfilled, (state, action) => {
        state.analyzingLowStock = false;
        state.analysisSummary = action.payload.summary;
      })
      .addCase(analyzeLowStockAndCreatePurchase.rejected, (state, action) => {
        state.analyzingLowStock = false;
        state.analysisError = action.payload || 'Failed to perform AI low-stock analysis.';
      });
  },
});

export const {
  setInventoryProducts,
  upsertInventoryProduct,
  removeInventoryProduct,
  setInventoryLoading,
  setInventoryError,
  clearAnalysisNotice,
} = inventorySlice.actions;

export default inventorySlice.reducer;
