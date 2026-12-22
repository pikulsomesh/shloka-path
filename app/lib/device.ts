/** What the app is running on. It decides only what is shown, and nothing is sent anywhere. */

export const systems = ['android', 'iphone', 'ipad', 'windows', 'mac', 'linux', 'chromeos'] as const
export type System = (typeof systems)[number]
export type Browser = 'chrome' | 'edge' | 'samsung' | 'firefox' | 'safari' | 'opera' | 'other'

/** One entry for each guide in app/devices/guides.ts, and one choice each in Settings. */
export const kinds = ['android-phone', 'android-tablet', 'iphone', 'ipad', 'windows', 'mac', 'linux', 'chromeos'] as const
export type Kind = (typeof kinds)[number]

export interface Device {
  /** For install steps, advice and help. The layout follows the window instead, in CSS. */
  kind: Kind | 'unknown'
  system: System | 'unknown'
  browser: Browser
  /** Opened inside another app, such as Instagram, whose own browser cannot install anything. */
  insideApp: boolean
}

export interface Hints {
  /** navigator.maxTouchPoints */
  touchPoints: number
  /** A finger is the main pointer and nothing can hover, as on phones and tablets. */
  touchFirst?: boolean
  /** The shorter side of the screen in CSS pixels. */
  shortSide?: number
}

function systemOf(agent: string, { touchPoints, touchFirst }: Hints): Device['system'] {
  if (/iPhone|iPod/.test(agent)) return 'iphone'
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  if (/iPad/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1)) return 'ipad'
  if (/Android/.test(agent)) return 'android'
  if (/CrOS/.test(agent)) return 'chromeos'
  if (/Windows/.test(agent)) return 'windows'
  if (/Macintosh/.test(agent)) return 'mac'
  if (!/Linux|X11/.test(agent)) return 'unknown'
  // Android tablets often ask for the desktop view and then call themselves Linux. That has no Samsung browser,
  // and a Linux laptop with a touch screen still has a touchpad as its main pointer.
  return /SamsungBrowser/.test(agent) || touchFirst ? 'android' : 'linux'
}

function kindOf(system: Device['system'], agent: string, shortSide = 0): Device['kind'] {
  if (system !== 'android') return system
  // Android itself draws the line between phone and tablet at 600.
  const phone = /Android/.test(agent) ? /Mobile/.test(agent) : shortSide < 600
  return phone ? 'android-phone' : 'android-tablet'
}

export const systemOfKind = (kind: Kind): System => (kind === 'android-phone' || kind === 'android-tablet' ? 'android' : kind)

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

export function deviceOf(agent: string, hints: Hints): Device {
  const system = systemOf(agent, hints)
  const named = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|LinkedInApp|Snapchat|GSA\//.test(agent)
  // An Android app that shows a web page says "wv".
  return { kind: kindOf(system, agent, hints.shortSide), system, browser: browserOf(agent), insideApp: named || /; wv\)/.test(agent) }
}
