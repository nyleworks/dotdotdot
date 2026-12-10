import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative URLs: works on Netlify and on a GitHub Pages sub-path
  build: { assetsDir: 'static' }, // keep Vite's hashed files apart from public/assets
});
