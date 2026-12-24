import { defineConfig, devices } from '@playwright/test'

const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  // Pages and texts are fetched when they are opened, which can take a busy machine more than the usual five seconds.
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4173/shloka-path/', trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/shloka-path/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], launchOptions } },
    // Safari's engine is only installed on GitHub's machines. When a page gets shorter, it can take 0.1 seconds to settle its
    // scrolling, and a tap in that time misses. So the tests wait a moment after each tap, which is still faster than a person.
    ...(process.env.CI ? [{ name: 'iphone', use: { ...devices['iPhone 15'], launchOptions: { slowMo: 150 } }, testIgnore: '**/offline.spec.ts' }] : []),
  ],
})
