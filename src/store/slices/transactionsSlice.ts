import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  AuditLog,
  Customer,
  DailyClosing,
  Purchase,
  Sale,
  UdhaarLedgerEntry,
} from '../../types/domain';
import { clearAuthState, setAuthUser } from './authSlice';

export interface TransactionsState {
  shopId: string | null;
  customers: Customer[];
  sales: Sale[];
  purchases: Purchase[];
  udhaarLedger: UdhaarLedgerEntry[];
  auditLogs: AuditLog[];
  dailyClosings: DailyClosing[];
  loading: boolean;
  error: string | null;
}

const initialState: TransactionsState = {
  shopId: null,
  customers: [],
  sales: [],
  purchases: [],
  udhaarLedger: [],
  auditLogs: [],
  dailyClosings: [],
  loading: false,
  error: null,
};

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setCustomers(
      state,
      action: PayloadAction<{ shopId: string; customers: Customer[] }>
    ) {
      const { shopId, customers } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.customers = customers.filter((c) => c.shopId === shopId);
    },
    setSales(state, action: PayloadAction<{ shopId: string; sales: Sale[] }>) {
      const { shopId, sales } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.sales = sales.filter((s) => s.shopId === shopId);
    },
    setPurchases(
      state,
      action: PayloadAction<{ shopId: string; purchases: Purchase[] }>
    ) {
      const { shopId, purchases } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.purchases = purchases.filter((p) => p.shopId === shopId);
    },
    setUdhaarLedger(
      state,
      action: PayloadAction<{ shopId: string; entries: UdhaarLedgerEntry[] }>
    ) {
      const { shopId, entries } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.udhaarLedger = entries.filter((e) => e.shopId === shopId);
    },
    setAuditLogs(
      state,
      action: PayloadAction<{ shopId: string; logs: AuditLog[] }>
    ) {
      const { shopId, logs } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.auditLogs = logs.filter((l) => l.shopId === shopId);
    },
    setDailyClosings(
      state,
      action: PayloadAction<{ shopId: string; closings: DailyClosing[] }>
    ) {
      const { shopId, closings } = action.payload;
      if (!shopId) return;
      state.shopId = shopId;
      state.dailyClosings = closings.filter((c) => c.shopId === shopId);
    },
    setTransactionsLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setTransactionsError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(setAuthUser, (state, action) => {
        if (!action.payload.uid || action.payload.uid !== state.shopId) {
          state.shopId = action.payload.uid;
          state.customers = [];
          state.sales = [];
          state.purchases = [];
          state.udhaarLedger = [];
          state.auditLogs = [];
          state.dailyClosings = [];
          state.error = null;
        }
      })
      .addCase(clearAuthState, (state) => {
        state.shopId = null;
        state.customers = [];
        state.sales = [];
        state.purchases = [];
        state.udhaarLedger = [];
        state.auditLogs = [];
        state.dailyClosings = [];
        state.loading = false;
        state.error = null;
      });
  },
});

export const {
  setCustomers,
  setSales,
  setPurchases,
  setUdhaarLedger,
  setAuditLogs,
  setDailyClosings,
  setTransactionsLoading,
  setTransactionsError,
} = transactionsSlice.actions;

export default transactionsSlice.reducer;
