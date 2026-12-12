import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const CLUB_AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|flac|webm)$/i;

function scanClubAudioTracks(clubAudioDir: string) {
  if (!fs.existsSync(clubAudioDir)) return [];
  const entries = fs.readdirSync(clubAudioDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && CLUB_AUDIO_EXT_RE.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map((filename) => ({
      id: `file:${filename}`,
      title: filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || filename,
      filename,
      src: `/audio/club/${encodeURIComponent(filename)}`,
    }));
}

function betuahIdmSafeMediaPlugin(): Plugin {
  const tvDir = path.resolve(process.cwd(), 'public', 'videos', 'tv');
  const clubAudioDir = path.resolve(process.cwd(), 'public', 'audio', 'club');
  return {
    name: 'betuah-idm-safe-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url ?? '').split('?')[0];

        if (cleanUrl === '/audio/club/manifest.json') {
          const tracks = scanClubAudioTracks(clubAudioDir);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ tracks }));
          return;
        }

        if (cleanUrl.startsWith('/audio/club/')) {
          const relName = cleanUrl.slice('/audio/club/'.length);
          let decoded = relName;
          try {
            decoded = decodeURIComponent(relName);
          } catch {
            decoded = relName;
          }
          const resolved = path.resolve(clubAudioDir, decoded);
          if (
            !resolved.startsWith(clubAudioDir + path.sep) ||
            !fs.existsSync(resolved) ||
            !fs.statSync(resolved).isFile()
          ) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Audio not found');
            return;
          }

          if (req.headers['x-betuah-inline-media'] === '1') {
            const stat = fs.statSync(resolved);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/vnd.betuah.club-stream');
            res.setHeader('Content-Disposition', 'inline');
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Length', String(stat.size));
            fs.createReadStream(resolved).pipe(res);
            return;
          }
        }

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
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir ?? path.resolve(process.cwd(), 'dist');
      const manifestDir = path.resolve(outDir, 'audio', 'club');
      fs.mkdirSync(manifestDir, { recursive: true });
      const tracks = scanClubAudioTracks(clubAudioDir);
      fs.writeFileSync(
        path.resolve(manifestDir, 'manifest.json'),
        JSON.stringify({ tracks }, null, 2),
        'utf-8'
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), betuahIdmSafeMediaPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            if (
              id.includes('BandungCityMapBuilder') ||
              id.includes('BandungCityTextures') ||
              id.includes('bandungOsmDipatiUkurData') ||
              id.includes('BandungRoadNetwork') ||
              id.includes('DagoToUnikomStreetBuilder') ||
              id.includes('DipatiUkur') ||
              id.includes('NeoHotelDipatiUkurBuilder') ||
              id.includes('NeoToSekeloaRowBuilder') ||
              id.includes('SekeloaToRizkiEyeRowBuilder') ||
              id.includes('WarungNasiSpgBuilder') ||
              id.includes('UnikomSmartBuildingBuilder') ||
              id.includes('UnikomSmartBasementBuilder') ||
              id.includes('UnikomMiracleBuilder') ||
              id.includes('UnikommartBuilder') ||
              id.includes('UnikomNorthNeighborBuilder') ||
              id.includes('KostNspBuilder') ||
              id.includes('BetuahBuilder') ||
              id.includes('LabCourtyardBuilder') ||
              id.includes('CourtyardLivingWorld')
            ) {
              return 'world-builders';
            }
            return undefined;
          }
          if (id.includes('three')) return 'vendor-three';
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (
            id.includes('react') ||
            id.includes('zustand') ||
            id.includes('lucide-react')
          ) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    watch: {
      ignored: ['**/public/audio/club/**', '**/public/videos/tv/**'],
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
