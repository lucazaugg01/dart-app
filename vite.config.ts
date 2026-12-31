import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Prüfsumme über den ganzen Code: Handy und TV vergleichen damit, ob beide dieselbe Version zeigen.
const files = readdirSync('src', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`).sort();
const version = files.reduce((hash, file) => hash.update(file).update(readFileSync(file)), createHash('sha256')).digest('hex').slice(0, 10);

// base './': relative Pfade, damit die App auch auf GitHub Pages läuft
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [react()],
  // zwei Seiten: Handy (index.html) und Fernseher (receiver.html)
  build: { target: 'chrome87', rolldownOptions: { input: ['index.html', 'receiver.html'] } },
});
