import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' -> Capacitor (Android WebView) içinde göreli yollarla sorunsuz çalışır
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
});
