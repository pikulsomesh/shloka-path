import type { Script } from './scripts'
import { settings, showIn } from './settings.svelte'
import { texts, type Text } from './text'

/**
 * Adds the text's title where verses of several texts are listed together, because every list of names has its own
 * "Verse 7" and "Level 1". The first text keeps the short form, and other texts have section titles of their own.
 */
export const inText = (text: Text, title: string): string => (text !== texts[0] && text.kind === 'names' ? `${text.title}, ${title}` : title)

/** A title in Indian letters, or nothing where it holds English words, such as "chapters 12 and 15". */
export function titleInScript(title: string, script: Script = settings.script): string | undefined {
  if (script === 'roman' || !/^[\p{L}\p{M} -]+$/u.test(title) || /\b(and|the|from|for|of|to|with|verses?|names?|opening|closing|chapters?|prayers?)\b/i.test(title)) return
  const own = showIn(script, title.toLowerCase().normalize('NFC').replaceAll('-', ''))
  return /\p{Script=Latin}/u.test(own) ? undefined : own
}
