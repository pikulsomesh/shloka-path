import { deviceOf, kinds, systemOfKind, type Device, type Kind } from './device'

/** Kept on this device only. It is not part of the settings that sync, because it differs from device to device. */
const KEY = 'shloka-path-device'

function read(): Kind | 'auto' {
  try {
    const saved = localStorage.getItem(KEY)
    return kinds.find((kind) => kind === saved) ?? 'auto'
  } catch {
    return 'auto' // Storage is blocked.
  }
}

class ThisDevice {
  private seen: Device | undefined
  /** Worked out when it is first asked for, because the unit tests load this file without a browser. */
  get found(): Device {
    return (this.seen ??= deviceOf(navigator.userAgent, {
      touchPoints: navigator.maxTouchPoints,
      touchFirst: matchMedia('(pointer: coarse) and (hover: none)').matches,
      shortSide: Math.min(screen.width, screen.height),
    }))
  }
  chosen = $state(read())
  /** What was found, unless the reader has corrected it in Settings. */
  readonly now: Device = $derived(
    this.chosen === 'auto' ? this.found : { ...this.found, kind: this.chosen, system: systemOfKind(this.chosen) },
  )

  choose(kind: Kind | 'auto') {
    this.chosen = kind
    try {
      if (kind === 'auto') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, kind)
    } catch {
      // Storage is blocked, so the choice lasts until the app closes.
    }
  }
}

export const thisDevice = new ThisDevice()
