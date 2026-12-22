/** A set of items as part of an address. Item ids share most of their text, so each part is written only when it changes. */
const SHORT: Record<string, string> = { pieces: 'p', meaning: 'm', line: 'l', sense: 's' }
const FULL = Object.fromEntries(Object.entries(SHORT).map(([full, short]) => [short, full]))

export function toCode(ids: string[]): string {
  let before: string[] = []
  const parts = ids.map((id) => {
    const now = id.split('/')
    const text = now.map((part, i) => (part === before[i] ? '' : (SHORT[part] ?? part))).join('.')
    before = now
    return text
  })
  // The count comes last. It shows when a message has cut the link short.
  return [...parts, ids.length].join('_')
}

/** The ids in a link, or nothing when the link is damaged. */
export function fromCode(code: string): string[] | undefined {
  const parts = code.split('_')
  if (Number(parts.pop()) !== parts.length || !parts.length) return
  let before: string[] = []
  const ids = parts.map((part) => {
    before = part.split('.').map((piece, i) => (piece === '' ? (before[i] ?? '') : (FULL[piece] ?? piece)))
    return before.join('/')
  })
  return ids.every((id) => /^[a-z0-9-]+(\/[a-z0-9-]+)+$/.test(id)) ? ids : undefined
}
