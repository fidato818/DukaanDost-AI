// Auto-generated standalone ESM Vercel Serverless Function — do not edit directly.


// server/firebaseTokenVerifier.ts
import crypto from "crypto";
var GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
var cachedCerts = null;
function decodeBase64UrlJson(segment) {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  const json = Buffer.from(normalized, "base64").toString("utf-8");
  return JSON.parse(json);
}
function decodeBase64UrlBuffer(segment) {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64");
}
function parseMaxAgeMs(cacheControlHeader) {
  if (!cacheControlHeader) return 3600 * 1e3;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return 3600 * 1e3;
  const sec = Number(match[1]);
  return Number.isFinite(sec) && sec > 0 ? sec * 1e3 : 3600 * 1e3;
}
async function fetchGooglePublicCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (HTTP ${res.status}).`);
  }
  const certs = await res.json();
  const ttlMs = parseMaxAgeMs(res.headers.get("cache-control"));
  cachedCerts = {
    certs,
    expiresAtMs: now + ttlMs
  };
  return certs;
}
async function verifyFirebaseIdToken(idToken, projectId) {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported ID token algorithm or missing key ID.");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec - 60) {
    throw new Error("Firebase ID token has expired.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at timestamp is invalid.");
  }
  if (typeof payload.auth_time === "number" && payload.auth_time > nowSec + 300) {
    throw new Error("Firebase ID token auth_time is invalid.");
  }
  if (payload.aud !== projectId) {
    throw new Error(`Invalid Firebase token audience.`);
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error(`Invalid Firebase token issuer.`);
  }
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) {
    throw new Error("Invalid Firebase token subject.");
  }
  let certs = await fetchGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error("No matching Google public certificate found for ID token.");
  }
  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = decodeBase64UrlBuffer(signatureB64);
  const isValid = verifier.verify(pem, signature);
  if (!isValid) {
    throw new Error("Invalid Firebase ID token signature.");
  }
  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    email_verified: payload.email_verified === true
  };
}

// server/healthHandler.ts
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
function resolveRuntimeDir() {
  try {
    if (typeof __dirname === "string" && __dirname) {
      return __dirname;
    }
  } catch {
  }
  try {
    if (typeof import.meta !== "undefined" && typeof import.meta.url === "string" && import.meta.url) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
  }
  return process.cwd();
}
function resolveFirebaseProjectId() {
  const envProjectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  if (envProjectId) return envProjectId;
  const runtimeDir = resolveRuntimeDir();
  const candidatePaths = [
    path.resolve(process.cwd(), "firebase-applet-config.json"),
    path.resolve(runtimeDir, "..", "firebase-applet-config.json"),
    path.resolve(runtimeDir, "..", "..", "firebase-applet-config.json"),
    path.resolve(runtimeDir, "firebase-applet-config.json")
  ];
  for (const configPath of candidatePaths) {
    try {
      if (fs.existsSync(configPath)) {
        const raw = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        if (raw.projectId) return raw.projectId;
      }
    } catch (err) {
      console.error("Failed to parse firebase-applet-config.json:", err);
    }
  }
  return "contract-guard-ai-515510";
}
function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
}

// server/handlers.ts
async function getGeminiClient() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment variables and redeploy."
    );
  }
  const { GoogleGenAI: GoogleGenAICtor } = await import("@google/genai");
  return new GoogleGenAICtor({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
function formatServerError(err, fallback) {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  if (err && typeof err === "object" && "message" in err) {
    const msg = String(err.message || "").trim();
    if (msg) return msg;
  }
  return fallback;
}
async function verifyBearerAuth(authorizationHeader) {
  const rawHeader = Array.isArray(authorizationHeader) ? authorizationHeader[0] : authorizationHeader;
  if (!rawHeader || !rawHeader.startsWith("Bearer ")) {
    return {
      error: {
        status: 401,
        body: { error: "Authentication required. Please sign in to your shop account." }
      }
    };
  }
  const token = rawHeader.slice("Bearer ".length).trim();
  if (!token) {
    return {
      error: {
        status: 401,
        body: { error: "Missing authentication token." }
      }
    };
  }
  try {
    const decoded = await verifyFirebaseIdToken(token, resolveFirebaseProjectId());
    if (!decoded.email_verified) {
      return {
        error: {
          status: 403,
          body: { error: "Verified email account is required." }
        }
      };
    }
    return {
      user: {
        uid: decoded.uid,
        email: decoded.email
      }
    };
  } catch (err) {
    console.error("Token verification failed:", err);
    return {
      error: {
        status: 401,
        body: { error: "Invalid or expired session. Please sign in again." }
      }
    };
  }
}
async function handleTranscribeRequest(authorizationHeader, body) {
  const authResult = await verifyBearerAuth(authorizationHeader);
  if (authResult.error) return authResult.error;
  try {
    const { audioBase64, mimeType } = body;
    if (!audioBase64 || typeof audioBase64 !== "string") {
      return { status: 400, body: { error: "Audio data is required." } };
    }
    const allowedMime = [
      "audio/webm",
      "audio/mp4",
      "audio/ogg",
      "audio/wav",
      "audio/mpeg",
      "audio/webm;codecs=opus"
    ];
    const safeMime = mimeType && allowedMime.some((m) => mimeType.startsWith(m.split(";")[0])) ? mimeType.split(";")[0] : "audio/webm";
    const ai = await getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          { inlineData: { mimeType: safeMime, data: audioBase64 } },
          {
            text: "Transcribe this Pakistani kiryana shopkeeper voice command accurately. If spoken in Urdu or Roman Urdu, transcribe clearly in Roman Urdu (or Urdu if clearly preferred) preserving exact product names, numbers, and customer names. Output only the clean transcript text without extra commentary."
          }
        ]
      }
    });
    return {
      status: 200,
      body: { transcript: (response.text || "").trim() }
    };
  } catch (err) {
    console.error("Transcription error:", err);
    return {
      status: 500,
      body: { error: formatServerError(err, "Failed to transcribe audio.") }
    };
  }
}

// server/vercelAdapter.ts
function sendJson(res, status, body) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    const target = res.status(status);
    if (typeof target.json === "function") {
      target.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
async function parseRequestBody(req) {
  if (req.body !== void 0 && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body) || {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString("utf-8")) || {};
      } catch {
        return {};
      }
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 15 * 1024 * 1024;
    req.on("data", (chunk) => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BYTES) {
        reject(new Error("Request payload exceeds limit. Please upload a smaller image or audio clip."));
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf-8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) || {});
      } catch {
        reject(new Error("Invalid JSON request body."));
      }
    });
    req.on("error", (err) => reject(err));
  });
}
function createVercelHandler(allowedMethod, fn) {
  return async (req, res) => {
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== allowedMethod) {
      sendJson(res, 405, { error: `Method ${req.method || "UNKNOWN"} not allowed.` });
      return;
    }
    try {
      const body = allowedMethod === "POST" ? await parseRequestBody(req) : {};
      const result = await fn(req.headers.authorization, body);
      sendJson(res, result.status, result.body);
    } catch (err) {
      console.error("Vercel API route error:", err);
      const message = err instanceof Error ? err.message : "Server error occurred.";
      sendJson(res, 500, { error: message });
    }
  };
}

// server/vercelEntries/agent/transcribe.ts
var run = createVercelHandler("POST", handleTranscribeRequest);
async function handler(req, res) {
  return run(req, res);
}
export {
  handler as default
};
