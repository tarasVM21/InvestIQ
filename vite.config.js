import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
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

export default defineConfig({
  base: './',
  plugins: [loadPartials(), react()],
  build: {
    rollupOptions: {
      input: {
        board: resolve('board.html'),
      },
    },
  },
});
