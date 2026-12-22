/**
 * The app's own words in the reader's language.
 *
 * In markup write plain English. tools/labels/markup.ts has it looked up while the app is built.
 * In a script write t('Play') or t`Verse ${n}`, inside a function or $derived, so that it follows a change of language.
 * For words that come from a table, such as the lines under "More to read", write {t(link.label)} where they are shown.
 *
 * The English is the key, so new or changed English shows as it is until somebody translates it: tools/labels.ts.
 */
export type Labels = Readonly<Record<string, string>>

let current = (): { language: string; labels?: Labels } => ({ language: 'en' })
/** app/lib/language.svelte.ts says which language is in use. This file stays free of Svelte, because tools run it too. */
export const useLabels = (read: typeof current): void => void (current = read)

/** For dates and times. A browser that does not know the first writes them in English. */
export const locales = (): string[] => {
  const { language } = current()
  return language === 'en' ? ['en-US'] : [`${language}-IN`, 'en-US']
}

const fill = (text: string, values: readonly unknown[]): string =>
  values.length ? text.replace(/\{(\d+)\}/g, (_, n) => String(values[Number(n) - 1] ?? '')) : text

const keys = new WeakMap<TemplateStringsArray, string>()
const keyOf = (strings: TemplateStringsArray): string => {
  let key = keys.get(strings)
  if (key === undefined) keys.set(strings, (key = strings.reduce((all, text, i) => `${all}{${i}}${text}`)))
  return key
}

/** The translation of an English label, or the English. */
export function t(english: string | TemplateStringsArray, ...values: unknown[]): string {
  const key = typeof english === 'string' ? english : keyOf(english)
  return fill(current().labels?.[key] ?? key, values)
}

const TAG = /<\/?\d+\/?>/
const split = new Map<string, string[]>()

/** One stretch of a sentence that has links or bold words in it. "Read <1>Help</1> first" has three. Only the build writes this. */
export function part(english: string, index: number, ...values: unknown[]): string {
  const text = current().labels?.[english] ?? english
  let parts = split.get(text)
  if (!parts) split.set(text, (parts = text.split(TAG)))
  return fill(parts[index] ?? '', values)
}
