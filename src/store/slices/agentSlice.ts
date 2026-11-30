import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { sendAgentChatRequest } from '../../services/agentApi';
import { commitAgentAction } from '../../services/firestoreService';
import type {
  AgentChatResponse,
  AgentIntentDomain,
  PendingAgentAction,
  ToolTraceStep,
} from '../../types/domain';
import type { RootState } from '../index';
import { clearAuthState, setAuthUser, setProfile } from './authSlice';

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreviewUrl?: string;
  timestampIso: string;
  routedIntent?: AgentIntentDomain;
  routedDomains?: AgentIntentDomain[];
  toolTrace?: ToolTraceStep[];
  pendingActions?: PendingAgentAction[];
}

export interface AgentState {
  shopId: string | null;
  sessionId: string;
  messages: AgentMessage[];
  busy: boolean;
  committingActionId: string | null;
  lastRoutedIntent: AgentIntentDomain | null;
  error: string | null;
}

const generateSessionId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `sess_${Date.now()}`;

const createWelcomeMessage = (
  shopName?: string,
  languagePreference: 'roman_urdu' | 'urdu' | 'english' = 'roman_urdu'
): AgentMessage => {
  const shopLabel = shopName ? `${shopName} ` : '';
  let text = '';
  if (languagePreference === 'urdu') {
    text = `السلام علیکم! میں ${shopLabel}کے لیے آپ کا DukaanDost AI اسسٹنٹ ہوں۔ آپ اردو، رومن اردو یا انگریزی میں بول کر یا لکھ کر دکان کا حساب چلا سکتے ہیں — مثلاً "آج 5 کلو چینی فروخت ہوئی ہے"، "علی نے 2,000 روپے ادھار واپس کیے" یا سپلائر بل کی تصویر اپ لوڈ کریں۔`;
  } else if (languagePreference === 'english') {
    text = `Assalam-o-Alaikum! I am your DukaanDost AI retail operations assistant${shopName ? ` for ${shopName}` : ''}. Speak or type in English, Roman Urdu, or Urdu to record sales, check stock, manage customer udhaar, or scan supplier invoices.`;
  } else {
    text = `Assalam-o-Alaikum! Main ${shopLabel}ka DukaanDost AI agent hoon. Aap Urdu, Roman Urdu ya English mein bol kar ya likh kar apni dukan ka hisaab kar sakte hain — jaise "Aj 5 kilo cheeni sale hui hai, stock update karo", "Ali ne 2,000 rupay udhaar wapas kiye", ya supplier invoice ki photo upload karein.`;
  }
  return {
    id: 'welcome_msg',
    role: 'assistant',
    text,
    timestampIso: new Date().toISOString(),
  };
};

function getStoredLanguagePreference(): 'roman_urdu' | 'urdu' | 'english' {
  if (typeof window === 'undefined') return 'roman_urdu';
  try {
    const saved = window.localStorage.getItem('dukaandost_language');
    if (saved === 'urdu' || saved === 'roman_urdu' || saved === 'english') {
      return saved;
    }
  } catch {
    // Ignore storage read failure
  }
  return 'roman_urdu';
}

const initialState: AgentState = {
  shopId: null,
  sessionId: generateSessionId(),
  messages: [createWelcomeMessage(undefined, getStoredLanguagePreference())],
  busy: false,
  committingActionId: null,
  lastRoutedIntent: null,
  error: null,
};

export const dispatchAgentInteraction = createAsyncThunk<
  AgentChatResponse,
  {
    text: string;
    imageBase64?: string;
    imageMimeType?: string;
    imagePreviewUrl?: string;
  },
  { state: RootState; rejectValue: string }
>('agent/dispatchInteraction', async (payload, { getState, rejectWithValue }) => {
  const state = getState();
  const { uid, emailVerified, activeShopId, profile } = state.auth;
  if (!uid || !emailVerified || !activeShopId || !profile || profile.ownerId !== uid) {
    return rejectWithValue('Shop session is not verified. Please sign in again.');
  }

  const history = state.agent.messages
    .filter((m) => m.id !== 'welcome_msg')
    .slice(-12)
    .map((m) => {
      if (m.role === 'assistant' && m.pendingActions && m.pendingActions.length > 0) {
        const actionSummary = m.pendingActions
          .map((a) => `${a.toolName}(${a.title}) [${a.status}]`)
          .join('; ');
        return {
          role: m.role,
          text: `${m.text}\n[Prepared action cards: ${actionSummary}]`,
        };
      }
      return {
        role: m.role,
        text: m.text,
      };
    });

  const activeLanguage = getStoredLanguagePreference() || profile.languagePreference;

  try {
    return await sendAgentChatRequest({
      message: payload.text,
      imageBase64: payload.imageBase64,
      imageMimeType: payload.imageMimeType,
      history,
      shopContext: {
        profile: {
          ...profile,
          languagePreference: activeLanguage,
        },
        products: state.inventory.products,
        customers: state.transactions.customers,
        recentSales: state.transactions.sales.slice(0, 60),
        recentPurchases: state.transactions.purchases.slice(0, 40),
        recentUdhaar: state.transactions.udhaarLedger.slice(0, 60),
      },
    });
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : 'Could not reach DukaanDost Agent.'
    );
  }
});

export const commitPendingAgentAction = createAsyncThunk<
  {
    messageId: string;
    actionId: string;
    recordId: string;
    summary: string;
  },
  {
    messageId: string;
    action: PendingAgentAction;
  },
  { state: RootState; rejectValue: { messageId: string; actionId: string; error: string } }
>('agent/commitPendingAction', async ({ messageId, action }, { getState, rejectWithValue }) => {
  const state = getState();
  const { uid, emailVerified, activeShopId } = state.auth;
  if (!uid || !emailVerified || activeShopId !== uid) {
    return rejectWithValue({
      messageId,
      actionId: action.id,
      error: 'Shop session is not verified.',
    });
  }
  try {
    const result = await commitAgentAction(uid, action, state.transactions.customers);
    return {
      messageId,
      actionId: action.id,
      recordId: result.recordId,
      summary: result.summary,
    };
  } catch (err) {
    return rejectWithValue({
      messageId,
      actionId: action.id,
      error: err instanceof Error ? err.message : 'Database commit failed.',
    });
  }
});

const agentSlice = createSlice({
  name: 'agent',
  initialState,
  reducers: {
    cancelPendingAction(
      state,
      action: PayloadAction<{ messageId: string; actionId: string }>
    ) {
      const msg = state.messages.find((m) => m.id === action.payload.messageId);
      const target = msg?.pendingActions?.find((a) => a.id === action.payload.actionId);
      if (target) {
        target.status = 'cancelled';
      }
      if (msg?.toolTrace && target) {
        const trace = msg.toolTrace.find((t) => t.toolName === target.toolName);
        if (trace) {
          trace.status = 'rejected';
        }
      }
    },
    clearConversationHistory(
      state,
      action: PayloadAction<
        { shopName?: string; languagePreference?: 'roman_urdu' | 'urdu' | 'english' } | undefined
      >
    ) {
      state.sessionId = generateSessionId();
      state.messages = [
        createWelcomeMessage(
          action.payload?.shopName,
          action.payload?.languagePreference
        ),
      ];
      state.lastRoutedIntent = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(setAuthUser, (state, action) => {
        const nextShopId =
          action.payload.uid && action.payload.emailVerified
            ? action.payload.uid
            : null;
        if (!nextShopId || nextShopId !== state.shopId) {
          state.shopId = nextShopId;
          state.sessionId = generateSessionId();
          state.messages = [createWelcomeMessage(undefined, getStoredLanguagePreference())];
          state.busy = false;
          state.committingActionId = null;
          state.lastRoutedIntent = null;
          state.error = null;
        }
      })
      .addCase(setProfile, (state, action) => {
        if (
          action.payload &&
          state.messages.length === 1 &&
          state.messages[0].id === 'welcome_msg'
        ) {
          const uiLang =
            typeof window !== 'undefined' && window.localStorage.getItem('dukaandost_language')
              ? getStoredLanguagePreference()
              : action.payload.languagePreference;
          state.messages[0] = createWelcomeMessage(action.payload.shopName, uiLang);
        }
      })
      .addCase(clearAuthState, (state) => {
        state.shopId = null;
        state.sessionId = generateSessionId();
        state.messages = [createWelcomeMessage(undefined, getStoredLanguagePreference())];
        state.busy = false;
        state.committingActionId = null;
        state.lastRoutedIntent = null;
        state.error = null;
      })
      .addCase(dispatchAgentInteraction.pending, (state, action) => {
        state.busy = true;
        state.error = null;
        state.messages.push({
          id: `u_${action.meta.requestId}`,
          role: 'user',
          text: action.meta.arg.text,
          imagePreviewUrl: action.meta.arg.imagePreviewUrl,
          timestampIso: new Date().toISOString(),
        });
      })
      .addCase(dispatchAgentInteraction.fulfilled, (state, action) => {
        state.busy = false;
        state.lastRoutedIntent = action.payload.routedIntent || 'general';
        state.messages.push({
          id: `a_${action.meta.requestId}`,
          role: 'assistant',
          text: action.payload.reply,
          timestampIso: new Date().toISOString(),
          routedIntent: action.payload.routedIntent,
          routedDomains: action.payload.routedDomains,
          toolTrace: action.payload.toolTrace,
          pendingActions: action.payload.pendingActions,
        });
      })
      .addCase(dispatchAgentInteraction.rejected, (state, action) => {
        state.busy = false;
        const msg = action.payload || 'Could not reach DukaanDost Agent.';
        state.error = msg;
        state.messages.push({
          id: `err_${action.meta.requestId}`,
          role: 'assistant',
          text: `Maaf kijiye, masla pesh aaya: ${msg}`,
          timestampIso: new Date().toISOString(),
        });
      })
      .addCase(commitPendingAgentAction.pending, (state, action) => {
        state.committingActionId = action.meta.arg.action.id;
      })
      .addCase(commitPendingAgentAction.fulfilled, (state, action) => {
        state.committingActionId = null;
        const msg = state.messages.find((m) => m.id === action.payload.messageId);
        const target = msg?.pendingActions?.find(
          (a) => a.id === action.payload.actionId
        );
        if (target) {
          target.status = 'committed';
          target.committedRecordId = action.payload.recordId;
        }
        if (msg?.toolTrace && target) {
          const trace = msg.toolTrace.find((t) => t.toolName === target.toolName);
          if (trace) {
            trace.status = 'committed';
          }
        }
        state.messages.push({
          id: `confirm_${action.meta.requestId}`,
          role: 'assistant',
          text: `Confirmed & saved to Cloud Firestore: ${action.payload.summary} (Ref: ${action.payload.recordId}).`,
          timestampIso: new Date().toISOString(),
        });
      })
      .addCase(commitPendingAgentAction.rejected, (state, action) => {
        state.committingActionId = null;
        if (action.payload) {
          const msg = state.messages.find((m) => m.id === action.payload?.messageId);
          const target = msg?.pendingActions?.find(
            (a) => a.id === action.payload?.actionId
          );
          if (target) {
            target.status = 'error';
            target.errorMessage = action.payload.error;
          }
        }
      });
  },
});

export const { cancelPendingAction, clearConversationHistory } = agentSlice.actions;

export default agentSlice.reducer;
