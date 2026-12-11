import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { handleAi } from './worker/ai.js';

const aiDevPlugin: Plugin = {
  name: 'geonix-ai-dev',
  configureServer(server) {
    server.middlewares.use('/api/ai', async (req, res) => {
      try {
        const chunks: Buffer[] = [];
        for await (const c of req as any) chunks.push(Buffer.from(c));
        const body = Buffer.concat(chunks);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers || {})) {
          if (v == null) continue;
          headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
        }
        const request = new Request(`http://localhost${req.url ?? '/api/ai'}`, {
          method: req.method ?? 'GET',
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body
        });
        const env = {
          GROQ_API_KEY: process.env.GROQ_API_KEY,
          GROQ_MODEL: process.env.GROQ_MODEL,
          GROQ_VISION_MODEL: process.env.GROQ_VISION_MODEL
        };
        const response = await handleAi(request as any, env as any);
        res.statusCode = response.status;
        response.headers.forEach((value: string, key: string) => res.setHeader(key, value));
        const buf = Buffer.from(await response.arrayBuffer());
        res.end(buf);
      } catch (e) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
  }
};

export default defineConfig({
  plugins: [
    react(),
    aiDevPlugin,
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon.svg'],
      manifest: {
        name: 'GEONIX',
        short_name: 'GEONIX',
        description: "Interaktiv 3D geometriya laboratoriyasi: kesimlar, hisoblar va masalalar.",
        lang: 'uz',
        theme_color: '#05070d',
        background_color: '#05070d',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true
      }
    })
  ],
  server: { host: '0.0.0.0', port: 3000 }
});
