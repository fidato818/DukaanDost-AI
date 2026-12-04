import { auth } from '../lib/firebase';
import type {
  AgentChatResponse,
  ChatHistoryTurn,
  ShopSnapshotForAgent,
} from '../types/domain';

async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first.');
  }
  return user.getIdToken();
}

async function parseApiJson<T>(res: Response, endpointLabel: string): Promise<T & { error?: string }> {
  const rawText = await res.text();
  let parsed: (T & { error?: string }) | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (parsed?.error) {
      throw new Error(parsed.error);
    }
    if (res.status === 404) {
      throw new Error(
        `${endpointLabel} endpoint not found (404). Make sure /api routes are deployed and GEMINI_API_KEY is configured.`
      );
    }
    if (res.status === 413) {
      throw new Error(
        'Uploaded invoice image or voice clip is too large for the server limit. Please try a smaller file.'
      );
    }
    if (res.status === 504) {
      throw new Error(
        'AI request timed out on the server. Please retry with a shorter prompt or smaller image.'
      );
    }
    const snippet =
      rawText && !rawText.trim().startsWith('<') ? rawText.trim().slice(0, 180) : '';
    throw new Error(
      snippet
        ? `${endpointLabel} failed (HTTP ${res.status}): ${snippet}`
        : `${endpointLabel} failed (HTTP ${res.status}).`
    );
  }

  if (!parsed) {
    throw new Error(
      `${endpointLabel} returned an unexpected non-JSON response. Check server deployment and GEMINI_API_KEY.`
    );
  }

  return parsed;
}

export async function sendAgentChatRequest(params: {
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  history: ChatHistoryTurn[];
  shopContext: ShopSnapshotForAgent;
}): Promise<AgentChatResponse> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/agent/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  return parseApiJson<AgentChatResponse>(res, 'AI Agent');
}

export async function transcribeShopAudio(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/agent/transcribe', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ audioBase64, mimeType }),
  });
  const data = await parseApiJson<{ transcript?: string }>(res, 'Audio transcription');
  return data.transcript || '';
}

export async function synthesizeAgentSpeech(text: string): Promise<string> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/agent/tts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text }),
  });
  const data = await parseApiJson<{ audioBase64?: string; mimeType?: string }>(
    res,
    'Speech generation'
  );
  if (!data.audioBase64) {
    throw new Error('Speech generation returned empty audio.');
  }
  return `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
}
