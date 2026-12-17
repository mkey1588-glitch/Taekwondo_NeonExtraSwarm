import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@mediapipe')) return 'vendor-mediapipe';
          if (id.includes('node_modules/three')) return 'vendor-three';
          if (id.includes('node_modules/react')) return 'vendor-react';
          if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
          if (id.includes('/src/engine/humanoid3d/')) return 'engine-humanoid3d';
          if (id.includes('/src/engine/combat/') || id.includes('/src/components/kyorugi/')) return 'arena-kyorugi';
          if (id.includes('/src/engine/poseCoach/') || id.includes('/src/components/poomsae/')) return 'arena-poomsae';
          if (id.includes('/src/data/')) return 'kukkiwon-data';
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
