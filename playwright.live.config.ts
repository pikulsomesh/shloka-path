import { defineConfig, devices } from '@playwright/test'

const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}

export default defineConfig({
  testDir: 'tests/live',
  timeout: 960_000, // Time for GitHub's servers to let go of the release before, see the test
  reporter: 'list',
  use: { baseURL: process.env.LIVE_URL ?? 'https://pikulsomesh.github.io/shloka-path/' },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], launchOptions } },
  ],
})
