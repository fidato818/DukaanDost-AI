import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { LanguagePreference } from '../types/domain';
import { clearAuthState, setAuthUser } from './slices/authSlice';

export type NavTab =
  | 'dashboard'
  | 'assistant'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'customers'
  | 'reports'
  | 'profile'
  | 'transactions'
  | 'settings';

export type { AgentMessage } from './slices/agentSlice';

interface ShopUiState {
  activeTab: NavTab;
  language: LanguagePreference;
}

const getInitialLanguageFromStorage = (): LanguagePreference => {
  if (typeof window === 'undefined') return 'roman_urdu';
  try {
    const saved = window.localStorage.getItem('dukaandost_language');
    if (saved === 'urdu' || saved === 'roman_urdu' || saved === 'english') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'roman_urdu';
};

const initialState: ShopUiState = {
  activeTab: 'assistant',
  language: getInitialLanguageFromStorage(),
};

const shopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {
    setActiveTab(state, action: PayloadAction<NavTab>) {
      state.activeTab = action.payload;
    },
    setLanguage(state, action: PayloadAction<LanguagePreference>) {
      state.language = action.payload;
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

export const { setActiveTab, setLanguage } = shopSlice.actions;

export default shopSlice.reducer;
