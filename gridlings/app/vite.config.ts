import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A plain static page: no server, no backend. Every path in the build is
// relative (base './'), so the page works under any address or sub-folder
// (https://makingmusic.github.io/games/gridlings/). `npm run site` copies
// the build into the game folder one level up, which is what gets published.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5192, strictPort: true },
  preview: { port: 5192, strictPort: true },
});
