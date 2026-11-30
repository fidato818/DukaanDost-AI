import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Product } from '../../types/domain';
import { clearAuthState, setAuthUser } from './authSlice';

export interface InventoryState {
  shopId: string | null;
  products: Product[];
  loading: boolean;
  error: string | null;
}

const initialState: InventoryState = {
  shopId: null,
  products: [],
  loading: false,
  error: null,
};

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
      // Strict shop-level isolation: retain only items belonging to the authenticated shopId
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
  },
  extraReducers: (builder) => {
    builder
      .addCase(setAuthUser, (state, action) => {
        if (!action.payload.uid || action.payload.uid !== state.shopId) {
          state.shopId = action.payload.uid;
          state.products = [];
          state.error = null;
        }
      })
      .addCase(clearAuthState, (state) => {
        state.shopId = null;
        state.products = [];
        state.loading = false;
        state.error = null;
      });
  },
});

export const {
  setInventoryProducts,
  upsertInventoryProduct,
  removeInventoryProduct,
  setInventoryLoading,
  setInventoryError,
} = inventorySlice.actions;

export default inventorySlice.reducer;
