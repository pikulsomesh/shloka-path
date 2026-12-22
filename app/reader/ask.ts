let asked = ''

/** Hands words over to the search on Read, which is the next page to open. */
export const askInside = (query: string): void => void (asked = query)

/** What the search starts with. It is handed over once. */
export function takeAsked(): string {
  const query = asked
  asked = ''
  return query
}
