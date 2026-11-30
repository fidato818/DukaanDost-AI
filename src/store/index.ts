import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import agentReducer from './slices/agentSlice';
import authReducer from './slices/authSlice';
import inventoryReducer from './slices/inventorySlice';
import transactionsReducer from './slices/transactionsSlice';
import shopReducer from './shopSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    inventory: inventoryReducer,
    transactions: transactionsReducer,
    agent: agentReducer,
    shop: shopReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
