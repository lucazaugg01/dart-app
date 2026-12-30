import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './': relative Pfade, damit die App auch auf GitHub Pages läuft
export default defineConfig({
  base: './',
  plugins: [react()],
  // zwei Seiten: Handy (index.html) und Fernseher (receiver.html)
  build: { target: 'chrome87', rolldownOptions: { input: ['index.html', 'receiver.html'] } },
});
