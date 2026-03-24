import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    proxy: {
      '/aimlapi': {
        target: 'https://api.aimlapi.com/v1',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/aimlapi/, ''),
      },
    },
  },
});