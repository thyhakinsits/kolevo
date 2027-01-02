import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';
import {createApiApp} from './server/api-app.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';

async function startServer() {
  const app = createApiApp();

  // ------------------------------------------------------------------------
  // Frontend Serving (Vite middleware in dev, dist/ static files in prod)
  // ------------------------------------------------------------------------
  if (!IS_PROD) {
    app.get('/__download/kolevo-updated-files.zip', (_req, res) => {
      const zipPath = path.resolve(__dirname, 'kolevo-updated-files.zip');
      if (fs.existsSync(zipPath)) {
        res.setHeader('Cache-Control', 'no-store');
        res.download(zipPath, 'kolevo-updated-files.zip');
        return;
      }
      res.status(404).json({error: 'Updated files archive not found.'});
    });
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use((req, res, next) => {
      // Never serve source maps or hidden dotfiles in production
      if (req.path.endsWith('.map') || /(^|\/)\./.test(req.path)) {
        res.status(404).end();
        return;
      }
      next();
    });
    app.use(express.static(distDir, {dotfiles: 'ignore'}));
    app.get('/', (_req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexPath) && indexPath.startsWith(distDir + path.sep)) {
        res.sendFile(indexPath);
        return;
      }
      res.status(404).end();
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    // Log startup status only — never print credential values
    process.stdout.write(`KOLEVO server listening on http://localhost:${PORT}\n`);
  });
}

// Guard standalone listener so importing server.ts never binds a port on serverless hosts
const isDirectExecution =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution && !process.env.VERCEL) {
  startServer().catch((err) => {
    process.stderr.write(
      `Failed to start server: ${err instanceof Error ? err.message : 'Unknown error'}\n`,
    );
    process.exit(1);
  });
}
