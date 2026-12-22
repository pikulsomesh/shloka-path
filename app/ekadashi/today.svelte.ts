import { today } from './calendar'

/** The date, kept right when the app is opened again after midnight. Call it while a component is being set up. */
export function currentDay(): { readonly value: string } {
  let value = $state(today())
  $effect(() => {
    const update = () => (value = today())
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  })
  return {
    get value() {
      return value
    },
  }
}

/** The time now, kept right to the minute. Call it while a component is being set up. */
export function currentTime(): { readonly value: number } {
  let value = $state(Date.now())
  $effect(() => {
    const update = () => (value = Date.now())
    const timer = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  })
  return {
    get value() {
      return value
    },
  }
}
