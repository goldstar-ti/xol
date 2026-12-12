import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  outputDir: 'node_modules/.pw-results',
  use: { baseURL: 'http://localhost:4173/xol/', viewport: { width: 2560, height: 1440 } },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/xol/', reuseExistingServer: false },
});
