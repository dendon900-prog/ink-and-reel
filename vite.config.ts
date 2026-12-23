import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const isSingle = process.env.SINGLE_FILE === '1';

export default defineConfig({
  base: './',
  plugins: isSingle ? [viteSingleFile()] : [],
  build: {
    target: 'es2022',
    assetsInlineLimit: isSingle ? 10_000_000 : 8192,
  },
});
