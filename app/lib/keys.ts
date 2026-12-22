/** The keys for someone at a computer. Only keys that write nothing are used, so dictation cannot set them off. */

import { holdInView } from './scroll'

const typing = 'input, select, textarea, [contenteditable]'
const pressable = `${typing}, button, summary, [role=button]`

/** Whether a key is free: nothing on the page or in the browser has its own use for it. */
function isFree(event: KeyboardEvent, users: string): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return false
  if (document.querySelector('dialog:modal')) return false
  return !(event.target instanceof Element && event.target.closest(users))
}

/** 1 for the right arrow, -1 for the left one, and 0 for anything else. */
export function arrow(event: KeyboardEvent): -1 | 0 | 1 {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  return step && isFree(event, typing) ? step : 0
}

export const isFreeSpace = (event: KeyboardEvent): boolean => event.key === ' ' && !event.repeat && isFree(event, pressable)

/** Ctrl and K, or Command and K on a Mac. */
export const isFind = (event: KeyboardEvent): boolean =>
  event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey

/** The arrows bring the next verse to the top of the page, or go back to the start of this one and then to the one before. */
export function stepVerse(event: KeyboardEvent): void {
  const step = arrow(event)
  if (!step) return
  const verses = [...document.querySelectorAll<HTMLElement>('main article[id]')]
  if (!verses[0]) return
  const line = parseFloat(getComputedStyle(verses[0]).scrollMarginTop)
  const top = (verse: HTMLElement) => verse.getBoundingClientRect().top - line
  const verse = step > 0 ? verses.find((each) => top(each) > 4) : verses.findLast((each) => top(each) < -4)
  if (!verse) return
  event.preventDefault()
  void holdInView(verse)
}
