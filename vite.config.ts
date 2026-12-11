// file: vite.config.ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base must match the GitHub Pages path: https://goldstar-ti.github.io/xol/
export default defineConfig({ base: '/xol/', plugins: [react()] });
