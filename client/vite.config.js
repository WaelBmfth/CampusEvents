import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuration Vite minimale (bootstrap).
// L'URL de l'API est fournie par `VITE_API_URL` (voir .env.example).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    strictPort: false,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
