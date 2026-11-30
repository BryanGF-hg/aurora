import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Keep the dev server and HMR on IPv4. Some Firefox/Codex environments
    // resolve localhost to ::1, where the server cannot bind reliably.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    open: false,
    hmr: {
      protocol: 'ws',
      host: '127.0.0.1',
      port: 5173,
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
