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
  const data = (await res.json()) as AgentChatResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Agent request failed.');
  }
  return data;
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
  const data = (await res.json()) as { transcript?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Audio transcription failed.');
  }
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
  const data = (await res.json()) as { audioBase64?: string; mimeType?: string; error?: string };
  if (!res.ok || !data.audioBase64) {
    throw new Error(data.error || 'Speech generation failed.');
  }
  return `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
}
