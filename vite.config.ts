import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
// base relativa: o mesmo build roda em qualquer subpasta. Fontes embutidas no CSS.
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022', assetsInlineLimit: (f) => /\.woff2?$/.test(f), chunkSizeWarningLimit: 1700 } });
