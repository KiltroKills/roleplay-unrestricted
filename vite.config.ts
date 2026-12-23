import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // The speech model runs in a worker that loads its parts with import().
  worker: { format: 'es' },
  // Bundled ahead of time, its worker would no longer be found in development.
  optimizeDeps: { exclude: ['phonon-tts'] },
  server: {
    host: true,
    port: 3000,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 3000,
    strictPort: true,
  },
});
