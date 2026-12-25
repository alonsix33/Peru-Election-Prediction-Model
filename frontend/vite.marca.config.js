// La guía de marca como página suelta. La usa scripts/generar_brandbook.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ base: './', plugins: [react()], publicDir: false, build: { assetsInlineLimit: 1e8, rollupOptions: { input: 'marca.html' } } });
