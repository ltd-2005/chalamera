import { defineConfig } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const pages = Object.fromEntries(
  readdirSync(root).filter((f) => f.endsWith('.html')).map((f) => [f.slice(0, -5), resolve(root, f)]),
);

// <!--include:name--> pulls in partials/name.html
const includes = () => ({
  name: 'partials',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      return html.replace(/<!--include:([\w-]+)-->/g, (_, n) => readFileSync(resolve(root, 'partials', `${n}.html`), 'utf8'));
    },
  },
});

export default defineConfig({
  base: './',
  plugins: [includes()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: { input: pages },
    chunkSizeWarningLimit: 700,
  },
});
