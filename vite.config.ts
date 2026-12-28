
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import {defineConfig} from 'vite';

function getScriptVersion(filePath: string): string {
  try {
    const content = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(content).digest('hex').slice(0, 10);
  } catch {
    return '';
  }
}

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'copy-static-runtime-dirs',
        apply: 'build',
        transformIndexHtml(html: string): string {
          return html.replace(
            /src=(["'])\.\/js\/(main|auth|app)\.js\1/g,
            (match: string, quote: string, name: string) => {
              const version = getScriptVersion(path.resolve(__dirname, 'js', `${name}.js`));
              return version ? `src=${quote}./js/${name}.js?v=${version}${quote}` : match;
            },
          );
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          for (const dir of ['js', 'assets']) {
            const fromDir = path.resolve(__dirname, dir);
            const toDir = path.resolve(distDir, dir);
            if (fs.existsSync(distDir) && fs.existsSync(fromDir)) {
              fs.cpSync(fromDir, toDir, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    build: {
      sourcemap: false,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          login: path.resolve(__dirname, 'login.html'),
          register: path.resolve(__dirname, 'register.html'),
          app: path.resolve(__dirname, 'app.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
