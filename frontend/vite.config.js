import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    cssCodeSplit: false,
    emptyOutDir: true,
    outDir: 'dist',
    rollupOptions: {
      input: 'src/index.js',
      output: {
        assetFileNames: (asset) => asset.name?.endsWith('.css')
          ? 'assets/viewer.css'
          : 'assets/[name][extname]',
        entryFileNames: 'assets/viewer.js',
      },
    },
  },
  test: {
    environment: 'jsdom',
    restoreMocks: true,
  },
});
