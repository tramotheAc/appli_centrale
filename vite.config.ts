import { existsSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Le point d'entrée de développement est source.html : le index.html de la racine est la
 * maquette construite en un seul fichier (npm run build:html), pour que GitHub Pages
 * « depuis la branche » et le double-clic servent directement une page qui fonctionne.
 * Dans dist/, l'entrée reprend son nom habituel : index.html.
 */
const entreeEnIndex = (): Plugin => ({
  name: 'entree-en-index',
  writeBundle(options) {
    const dir = options.dir ?? 'dist';
    if (existsSync(join(dir, 'source.html'))) renameSync(join(dir, 'source.html'), join(dir, 'index.html'));
  },
});

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), entreeEnIndex()],
  worker: { format: 'es' },
  server: { open: '/source.html' },
  build: { rollupOptions: { input: resolve(import.meta.dirname, 'source.html') } },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as never);
