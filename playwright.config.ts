import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  outputDir: 'node_modules/.pw-results',
  use: { baseURL: 'http://127.0.0.1:4173/xol/', viewport: { width: 2560, height: 1440 } },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173/xol/', reuseExistingServer: false },
});
