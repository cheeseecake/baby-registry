import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset base so the bundle loads whether it is served at a GitHub
  // Pages subpath (owner.github.io/repo) or at a custom domain root.
  base: './',
  plugins: [react()], // automatic JSX runtime — components no longer need `import React`
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:3000', changeOrigin: true }
    }
  },
  build: { outDir: 'dist', emptyOutDir: true }
});
