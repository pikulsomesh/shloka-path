const STEADY_FRAMES = 6
const LONGEST_MS = 3000

/**
 * Scrolls to an element, or until it is "top" pixels down the screen, and keeps it there while the page settles. Verses take their real height only once they
 * are near the screen, and lines move when the typefaces arrive. Stops as soon as the reader scrolls or taps,
 * or anything else scrolls the page.
 */
export function holdInView(element: HTMLElement, top?: number): Promise<void> {
  const hands = new AbortController()
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    window.addEventListener(type, () => hands.abort(), { signal: hands.signal, passive: true })
  const start = performance.now()
  let fonts = false
  document.fonts.ready.then(() => (fonts = true))
  let last = NaN
  let scrolled = NaN
  let steady = 0
  return new Promise((done) => {
    const look = () => {
      const waited = performance.now() - start
      if (hands.signal.aborted || !element.isConnected || (fonts && steady >= STEADY_FRAMES) || waited > LONGEST_MS) {
        hands.abort()
        return done()
      }
      // When something scrolls the page, the element moves with it. When verses above change height, the browser scrolls
      // to keep the element still.
      const moved = window.scrollY - scrolled
      if (Math.abs(moved) > 1 && Math.abs(element.getBoundingClientRect().top - last + moved) < Math.abs(moved) / 2) hands.abort()
      if (hands.signal.aborted) return done()
      if (top === undefined) element.scrollIntoView()
      else window.scrollBy({ top: element.getBoundingClientRect().top - top, behavior: 'instant' })
      const place = element.getBoundingClientRect().top
      steady = Math.abs(place - last) < 1 ? steady + 1 : 0
      last = place
      scrolled = window.scrollY
      requestAnimationFrame(look)
    }
    look()
  })
}
