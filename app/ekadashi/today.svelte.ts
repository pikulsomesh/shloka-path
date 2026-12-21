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
