import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the public site and the admin portal. A relative base works on GitHub Pages.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
      },
    },
  },
});
