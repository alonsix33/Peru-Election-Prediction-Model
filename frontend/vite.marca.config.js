// Solo para sacar la guía de marca como página suelta: npx vite build -c vite.marca.config.js --outDir CARPETA
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ base: './', plugins: [react()], publicDir: false, build: { rollupOptions: { input: 'marca.html' } } });
