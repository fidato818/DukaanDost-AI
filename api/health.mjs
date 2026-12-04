// Auto-generated standalone ESM Vercel Serverless Function — do not edit directly.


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
function handleHealthCheck() {
  return {
    status: 200,
    body: {
      status: "ok",
      service: "dukaandost-ai",
      geminiConfigured: Boolean(getGeminiApiKey()),
      firebaseProjectId: resolveFirebaseProjectId(),
      nodeVersion: process.version,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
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

// server/vercelEntries/health.ts
var run = createVercelHandler("GET", () => handleHealthCheck());
async function handler(req, res) {
  return run(req, res);
}
export {
  handler as default
};
