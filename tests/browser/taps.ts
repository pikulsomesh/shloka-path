import type { Page, TestInfo } from '@playwright/test'

/**
 * Notes every tap and what the sound does, and a failed test then prints them in its log.
 * That showed why taps were lost on GitHub's iPhone project: the page was still scrolling (2026-12-22).
 */
export async function noteTaps(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const taps: string[] = []
    ;(window as unknown as { taps: string[] }).taps = taps
    for (const type of ['play', 'playing', 'pause', 'emptied', 'error']) {
      // A sound that is not on the page tells only itself, so each is listened to when it is first played.
      const heard = new WeakSet<HTMLMediaElement>()
      const { play } = HTMLMediaElement.prototype
      HTMLMediaElement.prototype.play = function () {
        if (!heard.has(this)) this.addEventListener(type, () => taps.push(`${Math.round(performance.now())} sound: ${type}, lock screen ${navigator.mediaSession?.playbackState}`))
        heard.add(this)
        return play.call(this)
      }
    }
    for (const type of ['mousedown', 'mouseup', 'click', 'scroll', 'visibilitychange']) {
      addEventListener(type, (event) => {
        const target = event.target instanceof Element ? event.target : undefined
        const place = event instanceof MouseEvent ? ` at ${event.clientX}, ${event.clientY}` : ''
        const { top, bottom } = target?.getBoundingClientRect() ?? {}
        taps.push(`${Math.round(performance.now())} ${type}${place} ${target?.tagName ?? 'page'} "${target?.textContent?.trim().slice(0, 30) ?? ''}" ${top} to ${bottom}, scrolled ${scrollY}`)
      }, { capture: true, passive: true })
    }
  })
}

export async function printTaps(page: Page, { status, expectedStatus, title }: TestInfo): Promise<void> {
  if (status === expectedStatus) return
  const taps = await page.evaluate(() => (window as unknown as { taps?: string[] }).taps).catch(() => undefined)
  console.log(`Taps in "${title}":\n${taps?.slice(-60).join('\n') ?? 'not known'}`)
}
