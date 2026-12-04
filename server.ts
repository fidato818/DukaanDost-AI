import "dotenv/config";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import {
  initializeApp as initializeAdminApp,
  getApps as getAdminApps,
  getApp as getAdminApp,
} from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { GoogleGenAI } from "@google/genai";
import { runDukaanDostAgent } from "./server/agentEngine.ts";
import type {
  ChatHistoryTurn,
  ShopSnapshotForAgent,
} from "./src/types/domain.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase client config to obtain projectId for ID token verification (requires zero IAM)
const firebaseConfigPath = path.resolve(
  __dirname,
  "firebase-applet-config.json",
);
let firebaseProjectId = "";
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8")) as {
      projectId?: string;
    };
    firebaseProjectId = raw.projectId || "";
  } catch (err) {
    console.error("Failed to read firebase-applet-config.json:", err);
  }
}

const adminApp = getAdminApps().length
  ? getAdminApp()
  : initializeAdminApp(
      firebaseProjectId ? { projectId: firebaseProjectId } : undefined,
    );

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  // const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  console.log("GEMINI_API_KEY:", apiKey);
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface AuthenticatedRequest extends Request {
  uid?: string;
  userEmail?: string;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res
      .status(401)
      .json({
        error: "Authentication required. Please sign in to your shop account.",
      });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing authentication token." });
    return;
  }
  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: "Verified email account is required." });
      return;
    }
    req.uid = decoded.uid;
    req.userEmail = decoded.email || "";
    next();
  } catch (err) {
    console.error("Token verification failed:", err);
    res
      .status(401)
      .json({ error: "Invalid or expired session. Please sign in again." });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      service: "dukaandost-ai",
      timestamp: new Date().toISOString(),
    });
  });

  // 1. Voice Transcription Endpoint (Gemini 3.5 Transcribe)
  app.post(
    "/api/agent/transcribe",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { audioBase64, mimeType } = req.body as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!audioBase64 || typeof audioBase64 !== "string") {
          res.status(400).json({ error: "Audio data is required." });
          return;
        }
        const allowedMime = [
          "audio/webm",
          "audio/mp4",
          "audio/ogg",
          "audio/wav",
          "audio/mpeg",
          "audio/webm;codecs=opus",
        ];
        const safeMime =
          mimeType &&
          allowedMime.some((m) => mimeType.startsWith(m.split(";")[0]))
            ? mimeType.split(";")[0]
            : "audio/webm";

        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              { inlineData: { mimeType: safeMime, data: audioBase64 } },
              {
                text: "Transcribe this Pakistani kiryana shopkeeper voice command accurately. If spoken in Urdu or Roman Urdu, transcribe clearly in Roman Urdu (or Urdu if clearly preferred) preserving exact product names, numbers, and customer names. Output only the clean transcript text without extra commentary.",
              },
            ],
          },
        });
        res.json({ transcript: (response.text || "").trim() });
      } catch (err) {
        console.error("Transcription error:", err);
        const message =
          err instanceof Error ? err.message : "Failed to transcribe audio.";
        res.status(500).json({ error: message });
      }
    },
  );

  // 2. Spoken Confirmation TTS Endpoint (Gemini 3.8 Flash Lite TTS)
  app.post(
    "/api/agent/tts",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { text } = req.body as { text?: string };
        if (!text || typeof text !== "string") {
          res
            .status(400)
            .json({ error: "Text is required for speech generation." });
          return;
        }
        const cleanText = text.slice(0, 600);
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style:
                      "Warm, clear, helpful Pakistani shop assistant speaking naturally in Roman Urdu and English",
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Kore" },
              },
            },
          },
        });
        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          res.status(500).json({ error: "No audio returned by TTS model." });
          return;
        }
        res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
      } catch (err) {
        console.error("TTS error:", err);
        const message =
          err instanceof Error ? err.message : "Speech synthesis failed.";
        res.status(500).json({ error: message });
      }
    },
  );

  // 3. Primary Autonomous Agent Endpoint (Core Agent Engine + Intent Routing)
  app.post(
    "/api/agent/chat",
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { message, imageBase64, imageMimeType, history, shopContext } =
          req.body as {
            message?: string;
            imageBase64?: string;
            imageMimeType?: string;
            history?: ChatHistoryTurn[];
            shopContext?: ShopSnapshotForAgent;
          };

        if (
          (!message || typeof message !== "string" || !message.trim()) &&
          !imageBase64
        ) {
          res
            .status(400)
            .json({
              error:
                "Please provide a message, voice command, or invoice image.",
            });
          return;
        }
        if (!shopContext || !shopContext.profile) {
          res.status(400).json({ error: "Shop context is required." });
          return;
        }
        // Enforce shop-level isolation against verified Firebase UID
        if (shopContext.profile.ownerId !== req.uid) {
          res.status(403).json({ error: "Unauthorized shop access." });
          return;
        }

        const ai = getGeminiClient();
        const payload = await runDukaanDostAgent({
          ai,
          message: message || "",
          imageBase64,
          imageMimeType,
          history,
          shopContext,
        });
        res.json(payload);
      } catch (err) {
        console.error("Agent chat error:", err);
        const message =
          err instanceof Error ? err.message : "Agent processing failed.";
        res.status(500).json({ error: message });
      }
    },
  );

  const httpServer = http.createServer(app);

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        watch: null,
        ws: { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`DukaanDost AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
