/** Pages live behind the # so that every address works from a subfolder and offline. */
export interface Route {
  page: string
  rest: string[]
}

function decode(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return part // A stray percent sign.
  }
}

export function parseRoute(hash: string, pages: readonly string[]): Route {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  return pages.includes(first) ? { page: first, rest: rest.map(decode) } : { page: 'today', rest: [] }
}

/** Sent to the window once the page of a new address has been drawn. That can be later than hashchange, because pages and words are fetched. */
export const PAGE_SHOWN = 'page-shown'
