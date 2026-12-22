import { untrack } from 'svelte'
import { choices, keepLink, link, linkable, ownSettings, readSettings, remembered, settings } from '../lib/settings.svelte'
import type { Setting } from './format'
import type { ProgressStore } from './store'

type Key = keyof typeof choices
const keys = Object.keys(choices) as Key[]

const usable = (key: Key, value: unknown) => (choices[key] as readonly unknown[]).includes(value)

/** What the store holds for each choice, as far as this page knows. */
const known: Record<string, unknown> = { ...readSettings(null) }

/** Goes back to the defaults after the store was cleared. They are not saved, so an import can still replace them. */
export function resetSettings(): void {
  keepLink() // Nothing of a link is left either.
  Object.assign(known, readSettings(null))
  Object.assign(settings, readSettings(null))
}

/**
 * Keeps the choices on the Settings page and the saved progress in step, so that export and sync
 * carry them. The page itself keeps reading its own copy, which is ready before the first paint.
 * That copy is saved at once and the store a moment later, so when the page opens and they differ, the page's is newer.
 */
export function linkSettings(store: ProgressStore, saved: () => Record<string, Setting>): void {
  const applied: Record<string, number> = {}
  let own = remembered
  const fromLink = (key: Key): key is (typeof linkable)[number] => (linkable as readonly Key[]).includes(key)
  $effect.root(() => {
    $effect(() => {
      const values = saved()
      untrack(() => {
        // The reader's choices arrive on a device that had only a link's, such as by signing in. They take its place.
        if (link.unsent && linkable.some((key) => values[key] && usable(key, values[key].value))) {
          const { script, meanings, menus, languageFrom, scriptFrom } = readSettings(null)
          Object.assign(link.own ?? settings, { script, meanings, menus, languageFrom, scriptFrom })
          link.unsent = false
          own = new Set([...own].filter((key) => !fromLink(key as Key)))
        }
        for (const key of keys) {
          const setting = values[key]
          // An older time means this copy was read before the latest change was saved.
          if (!setting || setting.at <= (applied[key] ?? 0) || !usable(key, setting.value)) continue
          applied[key] = setting.at
          known[key] = setting.value
          if (!own.has(key)) Object.assign(link.own && fromLink(key) ? link.own : settings, { [key]: setting.value })
        }
        own = new Set()
      })
    })
    $effect(() => {
      const chosen = ownSettings()
      for (const key of keys) {
        const value = chosen[key]
        if (known[key] === value || (link.unsent && fromLink(key))) continue
        known[key] = value
        store.setSetting(key, value).catch(() => {}) // The page has its own copy.
      }
    })
  })
}
