import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleHealth } from './api/health.ts';
import { handleGenerate } from './api/generate.ts';
import { handleTrendingIdeas } from './api/trending-ideas.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    handleHealth(req, res);
  });

  app.post('/api/generate', (req, res) => {
    void handleGenerate(req, res);
  });

  app.post('/api/trending-ideas', (req, res) => {
    void handleTrendingIdeas(req, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jadi Gini Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
