/** What the app is running on. It decides only what is shown, and nothing is sent anywhere. */

export const systems = ['android', 'iphone', 'ipad', 'windows', 'mac', 'linux', 'chromeos'] as const
export type System = (typeof systems)[number]
export type Browser = 'chrome' | 'edge' | 'samsung' | 'firefox' | 'safari' | 'opera' | 'other'

export interface Device {
  system: System
  browser: Browser
  /** Opened inside another app, such as Instagram, whose own browser cannot install anything. */
  insideApp: boolean
}

function systemOf(agent: string, touchPoints: number): System {
  if (/iPhone|iPod/.test(agent)) return 'iphone'
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  if (/iPad/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1)) return 'ipad'
  if (/Android/.test(agent)) return 'android'
  if (/CrOS/.test(agent)) return 'chromeos'
  if (/Windows/.test(agent)) return 'windows'
  if (/Macintosh/.test(agent)) return 'mac'
  // Samsung's tablets ask for the desktop view and then call themselves Linux, which has no Samsung browser.
  return /SamsungBrowser/.test(agent) ? 'android' : 'linux'
}

function browserOf(agent: string): Browser {
  // Most browsers also claim to be Chrome or Safari, so those two come last.
  if (/SamsungBrowser/.test(agent)) return 'samsung'
  if (/Edg(e|A|iOS)?\//.test(agent)) return 'edge'
  if (/OPR\/|OPT\/|OPiOS/.test(agent)) return 'opera'
  if (/Firefox\/|FxiOS/.test(agent)) return 'firefox'
  if (/DuckDuckGo|YaBrowser|Vivaldi|UCBrowser|MiuiBrowser/.test(agent)) return 'other'
  if (/Chrome\/|Chromium\/|CriOS/.test(agent)) return 'chrome'
  return /Version\/.*Safari\//.test(agent) ? 'safari' : 'other'
}

/** `touchPoints` is navigator.maxTouchPoints. */
export function deviceOf(agent: string, touchPoints: number): Device {
  const system = systemOf(agent, touchPoints)
  const named = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|LinkedInApp|Snapchat|GSA\//.test(agent)
  // An Android app that shows a web page says "wv".
  return { system, browser: browserOf(agent), insideApp: named || /; wv\)/.test(agent) }
}
