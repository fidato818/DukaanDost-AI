import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export function resolveRuntimeDir(): string {
  try {
    if (typeof __dirname === 'string' && __dirname) {
      return __dirname;
    }
  } catch {
    // Ignore in ESM environments without __dirname
  }
  try {
    if (typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
    // Ignore if import.meta.url is unavailable in CJS bundles
  }
  return process.cwd();
}

export function resolveFirebaseProjectId(): string {
  const envProjectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (envProjectId) return envProjectId;

  const runtimeDir = resolveRuntimeDir();
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(runtimeDir, '..', 'firebase-applet-config.json'),
    path.resolve(runtimeDir, '..', '..', 'firebase-applet-config.json'),
    path.resolve(runtimeDir, 'firebase-applet-config.json'),
  ];

  for (const configPath of candidatePaths) {
    try {
      if (fs.existsSync(configPath)) {
        const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
        if (raw.projectId) return raw.projectId;
      }
    } catch (err) {
      console.error('Failed to parse firebase-applet-config.json:', err);
    }
  }

  return 'contract-guard-ai-515510';
}

export function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

export function handleHealthCheck(): ApiResult {
  return {
    status: 200,
    body: {
      status: 'ok',
      service: 'dukaandost-ai',
      geminiConfigured: Boolean(getGeminiApiKey()),
      firebaseProjectId: resolveFirebaseProjectId(),
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    },
  };
}
