import { appAssets } from './assets.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function loadPartials() {
  return {
    name: 'load-html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<load src="(src\/partials\/[a-z]+\.html)"\s*\/>/g, (_, file) =>
          readFileSync(resolve(file), 'utf8'),
        );
      },
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.html') && file.includes('/partials/')) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const id = loadEnv(
    mode,
    process.cwd(),
    'VITE_GOOGLE_CLIENT_ID',
  ).VITE_GOOGLE_CLIENT_ID?.trim();
  if (id && !/^\d+(?:-[a-zA-Z0-9_-]+)?\.apps\.googleusercontent\.com$/.test(id))
    throw new Error('VITE_GOOGLE_CLIENT_ID must be the public OAuth Web client ID.');
  return {
    base: './',
    appType: 'mpa',
    publicDir: '.static',
    plugins: [appAssets(), loadPartials(), react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/database'] },
        },
        input: {
          site: resolve('index.html'),
        },
      },
    },
  };
});
