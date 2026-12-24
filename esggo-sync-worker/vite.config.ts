import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    outDir: '../frontend/dist',
    emptyOutDir: true,
    target: 'es2022',
    minify: 'esbuild',
    rollupOptions: {
      input: 'src/client/main.tsx',
      output: {
        entryFileNames: 'assets/main.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/@supabase')) {
            return 'supabase-vendor';
          }
          if (
            id.includes('node_modules/@sinclair/typebox') ||
            id.includes('node_modules/msgpackr') ||
            id.includes('node_modules/neverthrow')
          ) {
            return 'kernel-vendor';
          }
          if (id.includes('node_modules/chart.js')) {
            return 'chart-vendor';
          }
          if (
            id.includes('/src/client/tcgMaster124') ||
            id.includes('/src/client/heroStarChartCatalog') ||
            id.includes('/src/client/rpgCatalog') ||
            id.includes('/src/client/tcgRealityCatalog') ||
            id.includes('/src/client/omniInnovations')
          ) {
            return 'rpg-catalogs';
          }
          if (
            id.includes('/src/client/rpgStore') ||
            id.includes('/src/client/tcgRealityEngine') ||
            id.includes('/src/client/heroStarChartEngine') ||
            id.includes('/src/client/omniSpriteBrain') ||
            id.includes('/src/client/lifeOsEngine') ||
            id.includes('/src/client/allianceEngine')
          ) {
            return 'rpg-engines';
          }
          return undefined;
        },
      },
    },
  },
  base: './',
});