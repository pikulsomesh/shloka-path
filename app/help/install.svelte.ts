export type Device = 'iphone' | 'android' | 'computer'

export function deviceOf(userAgent: string, touchPoints: number): Device {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iphone'
  // An iPad calls itself a Mac, but a Mac has no touch screen.
  if (/Macintosh/.test(userAgent) && touchPoints > 1) return 'iphone'
  return /Android/.test(userAgent) ? 'android' : 'computer'
}

/** Only Chrome and browsers built on it have this event, so TypeScript does not know it. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>
}

class Install {
  #event = $state.raw<InstallEvent | null>(null)
  installed = $state(false)
  readonly device = deviceOf(navigator.userAgent, navigator.maxTouchPoints)
  /** Whether the browser lets the app open its install window. */
  canAsk = $derived(this.#event !== null)

  /** Runs when the app opens, because the browser makes its offer only once, early on. */
  watch() {
    this.installed = matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)
    addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault()
      this.#event = event as InstallEvent
    })
    addEventListener('appinstalled', () => {
      this.installed = true
      this.#event = null
    })
  }

  async ask() {
    const event = this.#event
    this.#event = null // It works once.
    await event?.prompt()
  }
}

export const install = new Install()
