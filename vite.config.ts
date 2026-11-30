import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function betuahIdmSafeMediaPlugin(): Plugin {
  const tvDir = path.resolve(process.cwd(), 'public', 'videos', 'tv');
  return {
    name: 'betuah-idm-safe-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url ?? '').split('?')[0];

        if (cleanUrl.startsWith('/videos/tv/')) {
          const relName = cleanUrl.slice('/videos/tv/'.length);
          let decoded = relName;
          try {
            decoded = decodeURIComponent(relName);
          } catch {
            decoded = relName;
          }
          const resolved = path.resolve(tvDir, decoded);
          if (!resolved.startsWith(tvDir + path.sep) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Video not found');
            return;
          }

          if (req.headers['x-betuah-inline-media'] === '1') {
            const stat = fs.statSync(resolved);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/vnd.betuah.tv-stream');
            res.setHeader('Content-Disposition', 'inline');
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Length', String(stat.size));
            fs.createReadStream(resolved).pipe(res);
            return;
          }
        }

        if (cleanUrl.endsWith('.glb') || cleanUrl.endsWith('.gltf')) {
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader(
            'Content-Type',
            cleanUrl.endsWith('.glb') ? 'model/gltf-binary' : 'model/gltf+json'
          );
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), betuahIdmSafeMediaPlugin()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
