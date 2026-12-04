import type { IncomingMessage, ServerResponse } from 'http';
import type { ApiResult } from './healthHandler.ts';

export interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

export interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

function sendJson(res: VercelLikeResponse, status: number, body: Record<string, unknown>): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const target = res.status(status);
    if (typeof target.json === 'function') {
      target.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function parseRequestBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body as Record<string, unknown>;
    }
    if (typeof req.body === 'string') {
      try {
        return (JSON.parse(req.body) || {}) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        return (JSON.parse(req.body.toString('utf-8')) || {}) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BYTES = 15 * 1024 * 1024;
    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BYTES) {
        reject(new Error('Request payload exceeds limit. Please upload a smaller image or audio clip.'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve((JSON.parse(raw) || {}) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export function createVercelHandler(
  allowedMethod: 'GET' | 'POST',
  fn: (
    authorizationHeader: string | string[] | undefined,
    body: Record<string, unknown>
  ) => Promise<ApiResult> | ApiResult
) {
  return async (req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== allowedMethod) {
      sendJson(res, 405, { error: `Method ${req.method || 'UNKNOWN'} not allowed.` });
      return;
    }

    try {
      const body = allowedMethod === 'POST' ? await parseRequestBody(req) : {};
      const result = await fn(req.headers.authorization, body);
      sendJson(res, result.status, result.body);
    } catch (err) {
      console.error('Vercel API route error:', err);
      const message = err instanceof Error ? err.message : 'Server error occurred.';
      sendJson(res, 500, { error: message });
    }
  };
}
