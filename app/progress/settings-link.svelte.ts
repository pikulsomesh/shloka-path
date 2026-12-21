import { untrack } from 'svelte'
import { choices, readSettings, settings } from '../lib/settings.svelte'
import type { Setting } from './format'
import type { ProgressStore } from './store'

type Key = keyof typeof choices
const keys = Object.keys(choices) as Key[]

const usable = (key: Key, value: unknown) => (choices[key] as readonly unknown[]).includes(value)

/** What the store holds for each choice, as far as this page knows. */
const known: Record<string, unknown> = { ...readSettings(null) }

/** Goes back to the defaults after the store was cleared. They are not saved, so an import can still replace them. */
export function resetSettings(): void {
  Object.assign(known, readSettings(null))
  Object.assign(settings, readSettings(null))
}

/**
 * Keeps the choices on the Settings page and the saved progress in step, so that export and sync
 * carry them. The page itself keeps reading its own copy, which is ready before the first paint.
 */
export function linkSettings(store: ProgressStore, saved: () => Record<string, Setting>): void {
  const applied: Record<string, number> = {}
  $effect.root(() => {
    $effect(() => {
      const values = saved()
      untrack(() => {
        for (const key of keys) {
          const setting = values[key]
          // An older time means this copy was read before the latest change was saved.
          if (!setting || setting.at <= (applied[key] ?? 0) || !usable(key, setting.value)) continue
          applied[key] = setting.at
          known[key] = setting.value
          Object.assign(settings, { [key]: setting.value })
        }
      })
    })
    $effect(() => {
      for (const key of keys) {
        const value = settings[key]
        if (known[key] === value) continue
        known[key] = value
        store.setSetting(key, value).catch(() => {}) // The page has its own copy.
      }
    })
  })
}
