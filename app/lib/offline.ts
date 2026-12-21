export type OfflineState = 'unsupported' | 'preparing' | 'ready' | 'failed'

/** Registers the service worker and reports when the app can be used without a connection. */
export async function prepareOffline(report: (state: OfflineState) => void): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return report('unsupported')
  report('preparing')
  try {
    const base = import.meta.env.BASE_URL
    await navigator.serviceWorker.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
    await navigator.serviceWorker.ready
    report('ready')
  } catch {
    report('failed')
  }
}
