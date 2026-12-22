export const canIsolate = () => 'serviceWorker' in navigator && !import.meta.env.DEV

/**
 * A browser lets a page use several cores only if it arrives with special headers. The service worker adds them when the
 * address has "?isolated". Chrome, Edge and other Chromium browsers know a header that leaves the rest of the app alone.
 * Safari and Firefox need the older, strict pair.
 */
export async function isolate(isBusy: () => boolean): Promise<void> {
  const address = new URL(location.href)
  if (crossOriginIsolated || address.searchParams.has('isolated') || !canIsolate()) return
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
  }
  if (isBusy() || location.hash !== address.hash) return
  address.searchParams.set('isolated', 'userAgentData' in navigator ? '' : 'strict')
  location.replace(address)
}

/** The rest of the app goes back to its normal address, where signing in works in every browser. */
export function leaveIsolation() {
  const address = new URL(location.href)
  if (!address.searchParams.has('isolated')) return
  address.searchParams.delete('isolated')
  location.replace(address)
}
