import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import * as archiverPkg from 'archiver';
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

  // Dynamically generate and stream the latest codebase ZIP on demand (never stale/cached)
  app.get('/startup-tech-solutions-codebase.zip', (_req, res) => {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="startup-tech-solutions-codebase.zip"');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const { ZipArchive } = archiverPkg as unknown as {
      ZipArchive: new (options?: { zlib?: { level?: number } }) => {
        on: (event: string, listener: (err: Error) => void) => void;
        pipe: (dest: express.Response) => void;
        file: (filePath: string, data: { name: string }) => void;
        finalize: () => Promise<void>;
      };
    };
    const archive = new ZipArchive({ zlib: { level: 6 } });
    archive.on('error', (err: Error) => {
      console.error('[ZIP Export Error]', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to generate codebase archive' });
      }
    });

    archive.pipe(res);

    const excludedDirs = new Set(['node_modules', '.git', 'dist', '.aistudio', '.vercel', '.netlify']);
    const walkAndAppend = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(__dirname, fullPath).replace(/\\/g, '/');
        if (entry.isDirectory()) {
          if (excludedDirs.has(entry.name) || relPath === 'public/assets/aistudio') continue;
          walkAndAppend(fullPath);
        } else if (entry.isFile()) {
          if (
            entry.name.endsWith('.zip') ||
            entry.name === '.env' ||
            entry.name.endsWith('.sqlite-wal') ||
            entry.name.endsWith('.sqlite-shm')
          ) {
            continue;
          }
          archive.file(fullPath, { name: relPath });
        }
      }
    };

    walkAndAppend(__dirname);
    archive.finalize();
  });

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
