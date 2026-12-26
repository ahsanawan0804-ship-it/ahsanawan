import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite builds the React website into /dist.
// During local development the API is proxied to the Node server on port 3001.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001'
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
