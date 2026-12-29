import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './': relative Pfade, damit die App auch auf GitHub Pages läuft
export default defineConfig({ base: './', plugins: [react()] });
