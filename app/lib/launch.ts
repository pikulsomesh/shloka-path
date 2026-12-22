interface LaunchQueue {
  setConsumer(consumer: (launch: { targetURL?: string }) => void): void
}

/**
 * Opening the installed app again on a computer brings its window forward, so that sound goes on and the place is kept.
 * The manifest asks for this. Only an icon for one page, such as Listen, then moves the window to that page.
 */
export function followLaunches(): void {
  const queue = (window as { launchQueue?: LaunchQueue }).launchQueue
  queue?.setConsumer(({ targetURL }) => {
    const { hash } = new URL(targetURL ?? '', location.href)
    if (targetURL && hash) location.hash = hash
  })
}
