// file: vite.config.ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The content-security policy goes into built pages only: the dev server's React refresh preamble is an inline script it would block.
const CSP = "default-src 'self'; connect-src 'self' https://api.anthropic.com; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
const csp = { name: 'xol-csp', apply: 'build' as const, transformIndexHtml: (html: string) => html.replace('<meta name="viewport"', `<meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="viewport"`) };

// base must match the GitHub Pages path: https://goldstar-ti.github.io/xol/
export default defineConfig({ base: '/xol/', plugins: [react(), csp], test: { exclude: ['e2e/**', 'node_modules/**'] } });
