import { defineConfig, devices } from '@playwright/test'

const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}

// Runs the test build of the app against the Firebase emulator: npm run test:sync
export default defineConfig({
  testDir: 'tests/emulator',
  testMatch: '*.spec.ts',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'], launchOptions, baseURL: 'http://localhost:4174/shloka-path/', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx vite preview --outDir dist-sync --port 4174 --strictPort',
    url: 'http://localhost:4174/shloka-path/',
    reuseExistingServer: !process.env.CI,
  },
})
