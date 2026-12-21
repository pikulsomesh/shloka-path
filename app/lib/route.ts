/** Pages live behind the # so that every address works from a subfolder and offline. */
export const pages = ['today', 'read', 'settings', 'status', 'credits'] as const
export type Page = (typeof pages)[number]

export interface Route {
  page: Page
  rest: string[]
}

export function parseRoute(hash: string): Route {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const page = pages.find((name) => name === first)
  return page ? { page, rest } : { page: 'today', rest: [] }
}
