/** The page that the full reading was opened from, so that Close goes back there. */
let from = '#/today'

export const cameFrom = (): string => from

/** Notes the page that was left when the reading opens. */
export function notePage(oldAddress: string, newAddress: string): void {
  const before = new URL(oldAddress).hash
  const after = new URL(newAddress).hash
  if (after === '#/ekadashi/read' && before !== after) from = before || '#/today'
}

if (typeof window !== 'undefined')
  window.addEventListener('hashchange', ({ oldURL, newURL }) => notePage(oldURL, newURL), { capture: true })
