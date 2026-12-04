import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getApp as getAdminApp,
  getApps as getAdminApps,
  initializeApp as initializeAdminApp,
} from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { GoogleGenAI } from '@google/genai';
import { runDukaanDostAgent } from './agentEngine.ts';
import type { ChatHistoryTurn, ShopSnapshotForAgent } from '../src/types/domain.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveFirebaseProjectId(): string {
  const envProjectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (envProjectId) return envProjectId;

  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
    path.resolve(__dirname, 'firebase-applet-config.json'),
  ];

  for (const configPath of candidatePaths) {
    if (fs.existsSync(configPath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
        if (raw.projectId) return raw.projectId;
      } catch (err) {
        console.error('Failed to parse firebase-applet-config.json:', err);
      }
    }
  }

  return 'contract-guard-ai-515510';
}

const firebaseProjectId = resolveFirebaseProjectId();

const adminApp = getAdminApps().length
  ? getAdminApp()
  : initializeAdminApp({ projectId: firebaseProjectId });

export function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment variables and redeploy.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export interface VerifiedUser {
  uid: string;
  email: string;
}

export async function verifyBearerAuth(
  authorizationHeader?: string | string[]
): Promise<{ user?: VerifiedUser; error?: ApiResult }> {
  const rawHeader = Array.isArray(authorizationHeader)
    ? authorizationHeader[0]
    : authorizationHeader;

  if (!rawHeader || !rawHeader.startsWith('Bearer ')) {
    return {
      error: {
        status: 401,
        body: { error: 'Authentication required. Please sign in to your shop account.' },
      },
    };
  }

  const token = rawHeader.slice('Bearer '.length).trim();
  if (!token) {
    return {
      error: {
        status: 401,
        body: { error: 'Missing authentication token.' },
      },
    };
  }

  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) {
      return {
        error: {
          status: 403,
          body: { error: 'Verified email account is required.' },
        },
      };
    }
    return {
      user: {
        uid: decoded.uid,
        email: decoded.email || '',
      },
    };
  } catch (err) {
    console.error('Token verification failed:', err);
    return {
      error: {
        status: 401,
        body: { error: 'Invalid or expired session. Please sign in again.' },
      },
    };
  }
}

export function handleHealthCheck(): ApiResult {
  return {
    status: 200,
    body: {
      status: 'ok',
      service: 'dukaandost-ai',
      geminiConfigured: Boolean(getGeminiApiKey()),
      firebaseProjectId,
      timestamp: new Date().toISOString(),
    },
  };
}

export async function handleTranscribeRequest(
  authorizationHeader: string | string[] | undefined,
  body: Record<string, unknown>
): Promise<ApiResult> {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error) return authResult.error;

  try {
    const { audioBase64, mimeType } = body as { audioBase64?: string; mimeType?: string };
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return { status: 400, body: { error: 'Audio data is required.' } };
    }

    const allowedMime = [
      'audio/webm',
      'audio/mp4',
      'audio/ogg',
      'audio/wav',
      'audio/mpeg',
      'audio/webm;codecs=opus',
    ];
    const safeMime =
      mimeType && allowedMime.some((m) => mimeType.startsWith(m.split(';')[0]))
        ? mimeType.split(';')[0]
        : 'audio/webm';

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          { inlineData: { mimeType: safeMime, data: audioBase64 } },
          {
            text: 'Transcribe this Pakistani kiryana shopkeeper voice command accurately. If spoken in Urdu or Roman Urdu, transcribe clearly in Roman Urdu (or Urdu if clearly preferred) preserving exact product names, numbers, and customer names. Output only the clean transcript text without extra commentary.',
          },
        ],
      },
    });

    return {
      status: 200,
      body: { transcript: (response.text || '').trim() },
    };
  } catch (err) {
    console.error('Transcription error:', err);
    const message = err instanceof Error ? err.message : 'Failed to transcribe audio.';
    return { status: 500, body: { error: message } };
  }
}

export async function handleTtsRequest(
  authorizationHeader: string | string[] | undefined,
  body: Record<string, unknown>
): Promise<ApiResult> {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error) return authResult.error;

  try {
    const { text } = body as { text?: string };
    if (!text || typeof text !== 'string') {
      return { status: 400, body: { error: 'Text is required for speech generation.' } };
    }

    const cleanText = text.slice(0, 600);
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style:
                  'Warm, clear, helpful Pakistani shop assistant speaking naturally in Roman Urdu and English',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return { status: 500, body: { error: 'No audio returned by TTS model.' } };
    }

    return {
      status: 200,
      body: { audioBase64: base64Audio, mimeType: 'audio/wav' },
    };
  } catch (err) {
    console.error('TTS error:', err);
    const message = err instanceof Error ? err.message : 'Speech synthesis failed.';
    return { status: 500, body: { error: message } };
  }
}

export async function handleAgentChatRequest(
  authorizationHeader: string | string[] | undefined,
  body: Record<string, unknown>
): Promise<ApiResult> {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error || !authResult.user) {
    return authResult.error || { status: 401, body: { error: 'Authentication required.' } };
  }

  try {
    const {
      message,
      imageBase64,
      imageMimeType,
      history,
      shopContext,
    } = body as {
      message?: string;
      imageBase64?: string;
      imageMimeType?: string;
      history?: ChatHistoryTurn[];
      shopContext?: ShopSnapshotForAgent;
    };

    if ((!message || typeof message !== 'string' || !message.trim()) && !imageBase64) {
      return {
        status: 400,
        body: { error: 'Please provide a message, voice command, or invoice image.' },
      };
    }

    if (!shopContext || !shopContext.profile) {
      return {
        status: 400,
        body: { error: 'Shop context is required.' },
      };
    }

    if (shopContext.profile.ownerId !== authResult.user.uid) {
      return {
        status: 403,
        body: { error: 'Unauthorized shop access.' },
      };
    }

    const ai = getGeminiClient();
    const payload = await runDukaanDostAgent({
      ai,
      message: message || '',
      imageBase64,
      imageMimeType,
      history,
      shopContext,
    });

    return {
      status: 200,
      body: payload as unknown as Record<string, unknown>,
    };
  } catch (err) {
    console.error('Agent chat error:', err);
    const message = err instanceof Error ? err.message : 'Agent processing failed.';
    return { status: 500, body: { error: message } };
  }
}
