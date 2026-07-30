import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        batch: resolve(__dirname, 'batch.html'),
        grade: resolve(__dirname, 'grade.html')
      }
    }
  }
});
