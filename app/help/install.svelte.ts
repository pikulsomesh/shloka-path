import { deviceOf } from '../lib/device'

/** Only browsers built on Chrome have this event, so TypeScript does not know it. */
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
    this.#event = null // It works once. After that the page shows the steps.
    await event?.prompt()
  }
}

export const install = new Install()
