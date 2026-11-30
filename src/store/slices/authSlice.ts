import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ShopProfile } from '../../types/domain';

export interface AuthState {
  authReady: boolean;
  uid: string | null;
  activeShopId: string | null;
  userEmail: string | null;
  userPhotoUrl: string | null;
  emailVerified: boolean;
  dataLoading: boolean;
  profile: ShopProfile | null;
}

const initialState: AuthState = {
  authReady: false,
  uid: null,
  activeShopId: null,
  userEmail: null,
  userPhotoUrl: null,
  emailVerified: false,
  dataLoading: false,
  profile: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthUser(
      state,
      action: PayloadAction<{
        uid: string | null;
        email: string | null;
        photoUrl: string | null;
        emailVerified?: boolean;
      }>
    ) {
      const verified = Boolean(action.payload.emailVerified);
      state.authReady = true;
      state.uid = action.payload.uid;
      state.emailVerified = verified;
      // Shop-level access isolation: activeShopId is strictly bound to verified authenticated UID
      state.activeShopId =
        action.payload.uid && verified ? action.payload.uid : null;
      state.userEmail = action.payload.email;
      state.userPhotoUrl = action.payload.photoUrl;
      if (!action.payload.uid || !verified) {
        state.profile = null;
        state.dataLoading = false;
      }
    },
    setDataLoading(state, action: PayloadAction<boolean>) {
      state.dataLoading = action.payload;
    },
    setProfile(state, action: PayloadAction<ShopProfile | null>) {
      if (action.payload === null) {
        state.profile = null;
        return;
      }
      // Enforce shop-level isolation: ignore profile payloads not owned by activeShopId
      if (!state.activeShopId || action.payload.ownerId !== state.activeShopId) {
        return;
      }
      state.profile = action.payload;
    },
    clearAuthState(state) {
      state.uid = null;
      state.activeShopId = null;
      state.userEmail = null;
      state.userPhotoUrl = null;
      state.emailVerified = false;
      state.profile = null;
      state.dataLoading = false;
    },
  },
});

export const { setAuthUser, setDataLoading, setProfile, clearAuthState } =
  authSlice.actions;

export default authSlice.reducer;
