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

// The modules a page asks for as soon as it starts, and the two fonts, load together with the first script instead of one after another
const FIRST = { index: ['home', 'hero', 'gallery', 'stats', 'map', 'rooms'], gallery: ['wall'], rooms: ['rooms'], room: ['room'], story: ['extras'], dining: ['extras'] };
const preloads = {
  name: 'preloads', apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle, path }) {
      const files = Object.values(bundle ?? {}); const own = FIRST[path.replace(/^\/|\.html$/g, '')] ?? [];
      const js = files.filter((f) => f.type === 'chunk' && !f.isEntry && ['fx', 'grow', 'viewer', ...own].some((n) => f.moduleIds.some((m) => m.endsWith(`/src/${n}.js`))));
      const fonts = files.filter((f) => /(fraunces-latin-opsz|instrument-sans-latin-wght)-normal.*woff2$/.test(f.fileName));
      const tags = [...fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./${f.fileName}">`), ...js.map((f) => `<link rel="modulepreload" crossorigin href="./${f.fileName}">`)];
      return html.replace('</head>', `${tags.join('\n')}\n</head>`);
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [includes(), preloads],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: { input: pages },
    chunkSizeWarningLimit: 700,
  },
});
