import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleAgentChatRequest,
  handleHealthCheck,
  handleTranscribeRequest,
  handleTtsRequest,
} from './server/handlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const result = handleHealthCheck();
    res.status(result.status).json(result.body);
  });

  app.post('/api/agent/transcribe', async (req: Request, res: Response) => {
    const result = await handleTranscribeRequest(
      req.headers.authorization,
      (req.body || {}) as Record<string, unknown>
    );
    res.status(result.status).json(result.body);
  });

  app.post('/api/agent/tts', async (req: Request, res: Response) => {
    const result = await handleTtsRequest(
      req.headers.authorization,
      (req.body || {}) as Record<string, unknown>
    );
    res.status(result.status).json(result.body);
  });

  app.post('/api/agent/chat', async (req: Request, res: Response) => {
    const result = await handleAgentChatRequest(
      req.headers.authorization,
      (req.body || {}) as Record<string, unknown>
    );
    res.status(result.status).json(result.body);
  });

  const httpServer = http.createServer(app);

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        watch: null,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DukaanDost AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
