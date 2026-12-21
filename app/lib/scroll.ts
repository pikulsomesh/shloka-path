const STEADY_FRAMES = 6
const LONGEST_MS = 3000

/**
 * Scrolls to an element and keeps it there while the page settles. Verses take their real height only once they
 * are near the screen, and lines move when the typefaces arrive. Stops as soon as the reader scrolls or taps.
 */
export function holdInView(element: HTMLElement): Promise<void> {
  const hands = new AbortController()
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    window.addEventListener(type, () => hands.abort(), { signal: hands.signal, passive: true })
  const start = performance.now()
  let fonts = false
  document.fonts.ready.then(() => (fonts = true))
  let last = NaN
  let steady = 0
  return new Promise((done) => {
    const look = () => {
      const waited = performance.now() - start
      if (hands.signal.aborted || !element.isConnected || (fonts && steady >= STEADY_FRAMES) || waited > LONGEST_MS) {
        hands.abort()
        return done()
      }
      element.scrollIntoView()
      const place = element.getBoundingClientRect().top
      steady = Math.abs(place - last) < 1 ? steady + 1 : 0
      last = place
      requestAnimationFrame(look)
    }
    look()
  })
}
