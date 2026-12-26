import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
// One self-contained page, so the Android shell opens it from its own assets with nothing to fetch.
const single: Plugin = { name: 'single', enforce: 'post', generateBundle(_, b) {
  const html = b['index.html'] as { source: string }, js = Object.values(b).find(x => x.type === 'chunk') as { fileName: string; code: string }, css = Object.values(b).filter(x => x.type === 'asset' && x.fileName.endsWith('.css')) as { fileName: string; source: string }[];
  html.source = html.source.replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/g, '').replace('</head>', () => `<style>${css.map(c => c.source).join('')}</style></head>`).replace('</body>', () => `<script>${js.code.replace(/<\/script/g, '<\\/script')}</script></body>`);
  delete b[js.fileName]; for (const c of css) delete b[c.fileName];
} };
export default defineConfig({ base: './', plugins: [react(), single], build: { target: 'chrome120', assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, rollupOptions: { output: { format: 'iife' } } } });
