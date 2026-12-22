import type { Browser, Device, System } from '../lib/device'
import { t } from '../lib/labels'

export interface Guide {
  /** "Chrome on Android" */
  title: string
  steps: string[]
  /** Where the app is once it is installed. */
  find: string
  /** Something to know before installing. */
  note?: string
}

export const systemNames: Record<System, string> = {
  android: 'Android phone or tablet', iphone: 'iPhone', ipad: 'iPad', windows: 'Windows', mac: 'Mac', linux: 'Linux', chromeos: 'Chromebook',
}
const browserNames: Record<Browser, string> = {
  chrome: 'Chrome', edge: 'Edge', samsung: 'Samsung Internet', firefox: 'Firefox', safari: 'Safari', opera: 'Opera', other: 'your browser',
}
/** The browser whose steps are shown when someone asks about a device they are not on. */
export const usualBrowser: Record<System, Browser> = {
  android: 'chrome', iphone: 'safari', ipad: 'safari', windows: 'edge', mac: 'safari', linux: 'chrome', chromeos: 'chrome',
}

const finds: Record<System, string> = {
  android: 'Shloka Path is then on your Home screen or in your list of apps.',
  iphone: 'Shloka Path is then on your Home Screen.',
  ipad: 'Shloka Path is then on your Home Screen.',
  windows: 'Shloka Path is then in the Start menu.',
  mac: 'Shloka Path is then in your Applications folder.',
  linux: 'Shloka Path is then in your list of apps.',
  chromeos: 'Shloka Path is then in the Launcher.',
}

const apart = (inSafari: boolean) =>
  inSafari
    ? t('The installed app keeps its own progress and settings, apart from Safari. If you have already practised here, copy your progress in Settings first.')
    : t('The installed app keeps its own progress and settings, apart from the browser. If you have already practised here, copy your progress in Settings first.')

const homeScreen = ['Scroll down and tap Add to Home Screen.', 'If you see Open as Web App, leave it on. Then tap Add.']

const chromeOnComputer = [
  'Click the install button at the right end of the address bar.',
  'If it is not there, open the menu with three dots, then Cast, save, and share, then Install page as app.',
  'Follow the steps on the screen.',
]
const edgeOnComputer = [
  'Open the menu with three dots at the top of the window.',
  'Choose More tools, then Apps, then Install this site as an app.',
  'Follow the steps on the screen.',
]

function android(browser: Browser): string[] {
  switch (browser) {
    case 'chrome':
      return [
        'Tap the three dots beside the address.',
        'Tap Install and create shortcut, then Install. Some versions say Add to Home screen instead.',
        'Follow the steps on the screen.',
      ]
    case 'samsung':
      return ['Open the browser’s menu, the button with lines or dots.', 'Tap Add page to, then Home screen.', 'Tap Add. If you are asked again, tap Add once more.']
    case 'firefox':
      return ['Tap the menu with three dots.', 'Tap Add to Home screen. Some versions say Add app to Home screen.', 'Tap Add. If you are asked again, tap Add once more.']
    default:
      return ['Open the browser’s menu.', 'Tap Install app or Add to Home screen. If neither is there, open this page in Chrome.', 'Follow the steps on the screen.']
  }
}

function apple(system: 'iphone' | 'ipad', browser: Browser): string[] {
  if (browser === 'chrome') return ['Tap the Share button at the right of the address bar.', ...homeScreen]
  if (browser !== 'safari') return ['Open the browser’s Share menu.', 'Choose Add to Home Screen, then tap Add. If it is not there, open this page in Safari.']
  if (system === 'ipad') return ['Tap the Share button at the top of the screen, a square with an arrow.', ...homeScreen]
  return ['Tap the Share button, a square with an arrow. If you cannot see it, tap the three dots beside the address first, then Share.', ...homeScreen]
}

function computer(system: System, browser: Browser): string[] {
  if (browser === 'safari') return ['Open the File menu and choose Add to Dock. This needs macOS Sonoma or later.', 'Click Add.']
  if (browser === 'edge') return edgeOnComputer
  if (browser === 'chrome') return chromeOnComputer
  if (browser === 'firefox' && system === 'windows') {
    return ['Click the web apps button in the address bar. This needs a recent Firefox.', 'If Firefox asks to pin the app to the taskbar, click Yes.']
  }
  if (browser === 'firefox') {
    return [system === 'mac'
      ? t`Firefox cannot install apps on ${t(systemNames[system])}. Open this page in Safari or Chrome instead.`
      : t`Firefox cannot install apps on ${t(systemNames[system])}. Open this page in Chrome instead.`]
  }
  return ['Look for an install button in the address bar, or for Install in the browser’s menu.', 'If neither is there, open this page in Chrome.']
}

/** Everything but the kind, because phones and tablets with Android share their steps. */
export function guideFor({ system, browser, insideApp }: Omit<Device, 'kind'>): Guide {
  const find = system === 'unknown' ? 'Shloka Path then has an icon of its own.' : finds[system]
  if (insideApp) {
    const better = system === 'iphone' || system === 'ipad' ? 'Safari' : 'Chrome'
    return {
      title: t`Open this page in ${better} first`,
      steps: ['You are inside another app, which cannot install anything.', t`Open its menu and choose to open the page in your browser, or type this address into ${better}: pikulsomesh.github.io/shloka-path`, 'Then come back to this page for the steps.'],
      find,
    }
  }
  if (system === 'unknown') {
    return {
      title: 'On this device',
      steps: ['Open the browser’s menu and look for Install app or Add to Home screen.', 'If neither is there, choose your device from the list below.'],
      find,
    }
  }
  const [name, where] = [t(browserNames[browser]), t(systemNames[system])]
  const title = system === 'android' ? t`${name} on Android`
    : system === 'iphone' || system === 'ipad' ? t`${name} on an ${where}`
    : system === 'mac' || system === 'chromeos' ? t`${name} on a ${where}`
    : t`${name} on ${where}`
  if (system === 'android') return { title, steps: android(browser), find }
  if (system === 'iphone' || system === 'ipad') return { title, steps: apple(system, browser), find, note: apart(false) }
  return { title, steps: computer(system, browser), find, ...(system === 'mac' && browser === 'safari' && { note: apart(true) }) }
}
