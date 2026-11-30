import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { clearAuthState, setAuthUser } from './slices/authSlice';

export type NavTab =
  | 'dashboard'
  | 'assistant'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'customers'
  | 'reports'
  | 'settings';

export type { AgentMessage } from './slices/agentSlice';

interface ShopUiState {
  activeTab: NavTab;
}

const initialState: ShopUiState = {
  activeTab: 'assistant',
};

const shopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {
    setActiveTab(state, action: PayloadAction<NavTab>) {
      state.activeTab = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(setAuthUser, (state, action) => {
        if (!action.payload.uid) {
          state.activeTab = 'assistant';
        }
      })
      .addCase(clearAuthState, (state) => {
        state.activeTab = 'assistant';
      });
  },
});

export const { setActiveTab } = shopSlice.actions;

export default shopSlice.reducer;
