import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// El navegador mantiene un único origen para HTTP, WebSocket y reconexiones.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/sala.js': { target: 'http://localhost:8080' },
      '/api': { target: 'http://localhost:8080' },
      '/ws': { target: 'ws://localhost:8080', ws: true },
      // Acceso temporal al cliente completo existente, mientras se conecta la mesa 3D.
      '/clasico': {
        target: 'http://localhost:8080',
        rewrite: ruta => ruta.replace(/^\/clasico/, ''),
      },
    },
  },
});
