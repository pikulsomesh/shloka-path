import { devices } from '@playwright/test'
import base from './playwright.config'

/** Runs the speech page with the real listening model. .github/workflows/speech-page.yml downloads it first. */
export default {
  ...base,
  testDir: 'tests/speech',
  timeout: 300_000,
  projects: [{ name: 'laptop', use: devices['Desktop Chrome'] }],
}
