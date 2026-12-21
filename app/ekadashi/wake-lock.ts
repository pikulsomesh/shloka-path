export type ScreenState = 'asking' | 'on' | 'unavailable'

/** Keeps the screen on until the returned function is called. The browser drops the lock whenever the page is hidden. */
export function keepScreenOn(report: (state: ScreenState) => void): () => void {
  let lock: WakeLockSentinel | undefined
  let stopped = false

  async function ask() {
    if (stopped || document.visibilityState !== 'visible' || (lock && !lock.released)) return
    try {
      const granted = await navigator.wakeLock.request('screen')
      if (stopped) return void granted.release()
      lock = granted
      report('on')
    } catch {
      if (!stopped) report('unavailable') // Not supported, or refused to save battery.
    }
  }

  document.addEventListener('visibilitychange', ask)
  void ask()
  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', ask)
    void lock?.release()
  }
}
