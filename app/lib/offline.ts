export type OfflineState = 'unsupported' | 'preparing' | 'ready' | 'failed'

const HOUR = 3_600_000

/** Registers the service worker and reports when the app can be used without a connection. */
export async function prepareOffline(report: (state: OfflineState) => void): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return report('unsupported')
  report('preparing')
  try {
    const base = import.meta.env.BASE_URL
    const registration = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
    lookForUpdates(registration)
    if (!registration.active) await installed(registration.installing ?? registration.waiting)
    report('ready')
  } catch {
    // Without a connection registering can fail even though a saved copy is already in use.
    report((await navigator.serviceWorker.getRegistration().catch(() => undefined))?.active ? 'ready' : 'failed')
  }
}

function installed(worker: ServiceWorker | null): Promise<void> {
  return new Promise((done, fail) => {
    const look = () => {
      if (worker?.state === 'activated') done()
      else if (!worker || worker.state === 'redundant') fail(new Error('The app could not be saved'))
    }
    worker?.addEventListener('statechange', look)
    look()
  })
}

/** An installed app can stay open for weeks, so look again when someone comes back to it. */
function lookForUpdates(registration: ServiceWorkerRegistration) {
  let last = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < HOUR) return
    last = Date.now()
    registration.update().catch(() => {})
  })
}

/** Calls back when a newer release is saved and will be used at the next reload. Returns a function that stops it. */
export function onNewRelease(ready: () => void): () => void {
  if (!('serviceWorker' in navigator)) return () => {}
  let controlled = !!navigator.serviceWorker.controller
  const changed = () => {
    if (controlled) ready()
    controlled = true
  }
  navigator.serviceWorker.addEventListener('controllerchange', changed)
  return () => navigator.serviceWorker.removeEventListener('controllerchange', changed)
}
