import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The dev server proxies API and Socket.IO traffic to the Node backend,
// so the browser only ever talks to one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:4000', ws: true },
    },
  },
});
