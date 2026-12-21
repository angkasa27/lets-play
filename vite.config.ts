// Multi-page: the collection at /, each game in its own folder. styleguide.html stays dev-only.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        recall: resolve(import.meta.dirname, 'recall/index.html'),
        spot: resolve(import.meta.dirname, 'spot/index.html'),
      },
    },
  },
});
