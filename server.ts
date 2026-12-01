import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { initDatabase } from './server/db.js';
import { apiRouter } from './server/routes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  const eqArg = process.argv.find((arg) => arg.startsWith(`${flag}=`));
  return eqArg ? eqArg.split('=')[1] : undefined;
}

async function bootstrap() {
  // Initialize Database schemas & default data
  initDatabase();

  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const cliPort = parseCliArg('--port');
  const cliHost = parseCliArg('--host');
  const envPort = process.env.PORT;
  // In dev mode inside the container, PORT=8080 may be inherited from the outer Cloud Run proxy env;
  // prefer explicit --port or default to 3000 unless a non-8080 PORT is set.
  const PORT = Number(cliPort || (!isProd && envPort === '8080' ? 3000 : envPort) || 3000);
  const HOST = cliHost || '0.0.0.0';

  // Request parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Static assets folder for public images (e.g., logo, team photos)
  app.use(express.static(path.resolve(__dirname, 'public')));

  // Mount API Router
  app.use('/api', apiRouter);

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  if (!isProd) {
    // In dev, use Vite's middleware
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve built dist files
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[Startup Tech Solutions] Server running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server Error] Failed to launch server:', err);
  process.exit(1);
});
