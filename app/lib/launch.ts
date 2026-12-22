import { readPreset } from './preset'
import { followLink } from './settings.svelte'

interface LaunchQueue {
  setConsumer(consumer: (launch: { targetURL?: string }) => void): void
}

/**
 * Opening the installed app again on a computer brings its window forward, so that sound goes on and the place is kept.
 * The manifest asks for this. Only an icon for one page, such as Listen, or a link then moves the window to that page.
 */
export function followLaunches(): void {
  const queue = (window as { launchQueue?: LaunchQueue }).launchQueue
  queue?.setConsumer(({ targetURL }) => {
    if (!targetURL) return
    const { hash, search } = new URL(targetURL, location.href)
    // The first launch is also how this window opened, and main.ts has followed that link. Twice changes nothing.
    followLink(readPreset(search))
    if (hash) location.hash = hash
  })
}
