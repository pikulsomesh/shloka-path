import { defineConfig, devices, type Project } from '@playwright/test'
import base from './playwright.config.ts'

// A wider range of browsers and screens than every change is checked on. devices.yml runs it now and then.
// PW_BROWSERS picks browsers, such as "chromium,msedge". Without it, only Chromium runs.
const wanted = (process.env.PW_BROWSERS ?? 'chromium').split(',')
const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
// Safari's engine needs a moment after each tap, as playwright.config.ts explains.
const unhurried = { slowMo: 150 }

const android = (name: string, width: number, height: number): Project => ({
  name,
  use: { ...devices['Pixel 7'], viewport: { width, height }, screen: { width, height }, launchOptions },
})

const projects: Record<string, Project[]> = {
  chromium: [
    android('small-android', 320, 568),
    android('common-android', 360, 660),
    android('large-android', 448, 860),
    android('android-sideways', 860, 360),
    android('android-tablet', 800, 1180),
    { name: 'chrome', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'chrome-wide', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 970 }, launchOptions } },
  ],
  msedge: [{ name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } }],
  // Saving the app takes Firefox long on GitHub's Windows machines, whose disks are slow.
  firefox: [{ name: 'firefox', use: devices['Desktop Firefox'], timeout: 120_000 }],
  webkit: [
    { name: 'safari', use: { ...devices['Desktop Safari'], launchOptions: unhurried }, testIgnore: '**/offline.spec.ts' },
    { name: 'small-iphone', use: { ...devices['iPhone SE (3rd gen)'], launchOptions: unhurried }, testIgnore: '**/offline.spec.ts' },
    { name: 'large-iphone', use: { ...devices['iPhone 15 Pro Max'], launchOptions: unhurried }, testIgnore: '**/offline.spec.ts' },
    { name: 'ipad', use: { ...devices['iPad (gen 7)'], launchOptions: unhurried }, testIgnore: '**/offline.spec.ts' },
  ],
}

export default defineConfig({
  ...base,
  projects: wanted.flatMap((name) => {
    const found = projects[name]
    if (!found) throw new Error(`Unknown browser: ${name}`)
    return found
  }),
})
