import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
// O código-fonte do Phaser pergunta por estas chaves para saber o que incluir.
const phaser = { WEBGL_RENDERER: true, CANVAS_RENDERER: true, WEBGL_DEBUG: false, EXPERIMENTAL: false, PLUGIN_3D: false, PLUGIN_CAMERA3D: false, PLUGIN_FBINSTANT: false, FEATURE_SOUND: false };
const define = Object.fromEntries(Object.entries(phaser).flatMap(([k, v]) => [['typeof ' + k, String(v)], [k, String(v)]]));
// base relativa: o mesmo build roda em qualquer subpasta. Fontes embutidas no CSS.
export default defineConfig({ base: './', test: { testTimeout: 15000 }, plugins: [react()], define, build: { target: 'es2022', assetsInlineLimit: (f) => /\.woff2?$/.test(f), chunkSizeWarningLimit: 1700 } });
