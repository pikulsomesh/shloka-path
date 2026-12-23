import { expect, test, type Page } from '@playwright/test'
import { noteTaps, printTaps } from './taps'

/** Plays the real sound many times faster, so that a whole playlist fits in a test. */
const hurry = (page: Page) =>
  page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate')!
    Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', {
      ...rate,
      set(value: number) { rate.set!.call(this, value * 12) },
    })
  })

const place = (page: Page) => page.getByTestId('place')
const openChoices = (page: Page) => page.getByText('Choose what and how it plays').click()

/** By its button, or by its address where Listen leaves the button out: a wide window with a mouse. */
async function openDrive(page: Page) {
  const link = page.locator('a[href="#/drive"]')
  if (await link.isVisible()) await link.click()
  else await page.goto('./#/drive')
}

/** Chooses verses 1 to 10, as a learner would. */
async function chooseTen(page: Page) {
  await page.goto('./#/listen/now')
  await openChoices(page)
  await page.getByLabel('What to hear').selectOption('A set of ten')
}

test('driving mode plays ten shlokas to the end after one tap', async ({ page }) => {
  test.setTimeout(90_000)
  await hurry(page)
  await chooseTen(page)
  await openDrive(page)
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(place(page)).toHaveText('1 of 10')
  await expect(place(page)).toHaveText('10 of 10', { timeout: 60_000 })
  await expect(page.getByText('Finished.')).toBeVisible({ timeout: 20_000 })
})

test.beforeEach(({ page }) => noteTaps(page))
test.afterEach(({ page }, info) => printTaps(page, info))

test('the lock screen shows the shloka and controls it', async ({ page }) => {
  await page.addInitScript(() => {
    const handlers: Record<string, () => void> = {}
    Object.assign(window, { lockScreen: handlers })
    const original = MediaSession.prototype.setActionHandler
    // Not on the object itself: Safari's engine may make it anew when nothing holds it.
    MediaSession.prototype.setActionHandler = function (action, handler) {
      handlers[action] = handler as () => void
      original.call(this, action, handler)
    }
  })
  const press = (action: string) =>
    page.evaluate((name) => (window as unknown as { lockScreen: Record<string, () => void> }).lockScreen[name]!(), action)
  const title = () => page.evaluate(() => navigator.mediaSession.metadata?.title)

  await chooseTen(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  const first = await title()
  expect(first).toBeTruthy()
  await press('nexttrack')
  await expect(place(page)).toHaveText('2 of 10')
  expect(await title()).not.toBe(first)
  await press('pause')
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  // Once, Safari's engine still said "playing" just after the button had changed (2026-12-22). It has to come right by itself.
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.playbackState)).toBe('paused')
  await press('play')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await press('previoustrack')
  await expect(place(page)).toHaveText('1 of 10')
})

test('choices are remembered, and a pause gives the learner a turn', async ({ page }) => {
  await hurry(page)
  await page.goto('./#/listen/now')
  await openChoices(page)
  await page.getByLabel('What to hear').selectOption('One verse')
  await page.getByRole('radio', { name: '0.75×' }).check()
  await page.getByRole('radio', { name: 'After each line' }).check()
  await page.getByRole('radio', { name: '2', exact: true }).check()
  await page.reload()
  await openChoices(page)
  await expect(page.getByRole('radio', { name: '0.75×' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'After each line' })).toBeChecked()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByText('Your turn. Say it aloud.')).toBeVisible()
  await expect(place(page)).toHaveText('1 of 1, time 2 of 2')
  await expect(page.getByText('Finished.')).toBeVisible()
})

test('sound continues on other pages', async ({ page }) => {
  await page.goto('./#/listen/now')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.getByRole('link', { name: 'Read', exact: true }).click()
  const bar = page.getByRole('region', { name: 'Playing', exact: true })
  await bar.getByRole('button', { name: 'Pause' }).click()
  await bar.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('link', { name: 'Listen' }).click()
  await expect(bar).toBeHidden()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('player screens fit the width', async ({ page }) => {
  for (const name of ['listen/now', 'drive']) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (name === 'listen/now') {
      await openChoices(page)
      await page.getByLabel('What to hear').selectOption('Any range')
      await page.getByRole('checkbox', { name: 'Show meanings' }).check()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
  }
})

test('a new choice counts after leaving the screen and coming back', async ({ page }) => {
  const heading = page.getByRole('region', { name: 'Now playing' }).locator('strong')
  await page.goto('./#/listen/vsn-names-3')
  await expect(heading).toContainText('verse 3')
  await page.getByRole('link', { name: 'Read', exact: true }).click()
  await expect(heading).toBeHidden()
  await page.goto('./#/listen/vsn-names-9')
  await expect(heading).toContainText('verse 9')
  await openChoices(page)
  await page.getByLabel('What to hear').selectOption('A set of ten')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(place(page)).toHaveText('1 of 10')
  await page.getByRole('button', { name: 'Pause' }).click()
  await openDrive(page)
  await expect(place(page)).toHaveText('1 of 10')
  await page.getByRole('button', { name: 'End' }).click()
  await expect(page.getByText('verses 1 to 10')).toBeVisible()
})

test('Listen works when the browser refuses to store anything', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Refused', 'SecurityError') } })
  })
  await page.goto('./#/listen/now')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('someone who only listens presses Play, and continues another day', async ({ page }) => {
  await page.goto('./#/listen/now')
  const stage = page.getByRole('region', { name: 'Now playing' })
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const next = page.getByRole('button', { name: 'Next verse' })
  await next.click()
  await next.click()
  await expect(place(page)).toHaveText(/^3 of \d{3}$/)
  const stoppedAt = await stage.locator('strong').textContent()

  await page.reload()
  await expect(stage.locator('strong')).toHaveText(stoppedAt!)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(place(page)).toHaveText(/^3 of /)

  await page.reload()
  await page.getByRole('button', { name: 'Start from the beginning' }).click()
  await expect(place(page)).toHaveText(/^1 of /)
})

test('meanings follow the verse being heard', async ({ page }) => {
  await page.goto('./#/listen/vsn-names-1')
  await page.getByRole('checkbox', { name: 'Show meanings' }).check()
  await expect(page.getByRole('term').first()).toHaveText('viśvam')
  await expect(page.getByRole('term')).toHaveCount(9)
  await page.goto('./#/listen/vsn-names-2')
  await expect(page.getByRole('term').first()).toHaveText('pūtātmā')
})

test('a list of my own mixes texts, keeps its order and plays to the end', async ({ page }) => {
  await hurry(page)
  await page.goto('./#/listen/now')
  await openChoices(page)
  await page.getByLabel('What to hear').selectOption('A list')
  await page.getByRole('button', { name: 'Make a new list' }).click()
  const list = page.getByRole('region', { name: 'Your list' })
  await list.getByLabel('Name of the list').fill('Friday evening')
  await list.getByLabel('First verse').selectOption({ value: 'vsn-names-4' })
  await list.getByLabel('Last verse').selectOption({ value: 'vsn-names-5' })
  await list.getByRole('button', { name: 'Add to the list' }).click()
  await list.getByLabel('Add from').selectOption({ value: 'pancayudha' })
  await list.getByLabel('Last verse').selectOption({ index: 0 })
  await list.getByRole('button', { name: 'Add to the list' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await list.getByRole('button', { name: /^Move up: Śrī Pañcāyudha/ }).click()
  await expect(list.getByRole('listitem').first()).toContainText('Pañcāyudha')
  await page.getByRole('radio', { name: '1.2×' }).check()

  await page.reload()
  const stage = page.getByRole('region', { name: 'Now playing' })
  await expect(stage.locator('strong')).toContainText('Pañcāyudha')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(place(page)).toHaveText('3 of 3')
  await expect(stage.locator('strong')).toContainText('verse 5')
  await expect(page.getByText('Finished.')).toBeVisible()

  // The speed belongs to the list, not to everything else.
  await openChoices(page)
  await expect(page.getByRole('radio', { name: '1.2×' })).toBeChecked()
  await page.getByLabel('What to hear').selectOption('Whole text')
  await expect(page.getByRole('radio', { name: '1×', exact: true })).toBeChecked()
  await page.getByLabel('What to hear').selectOption('A list')
  await page.getByRole('button', { name: 'Delete this list' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'List', exact: true })).toHaveValue('ready-names')
})

test('learning by ear asks for each half line twice, then the lines together, also in Drive mode', async ({ page }) => {
  await page.goto('./#/listen/vsn-names-1')
  await openChoices(page)
  await page.getByRole('checkbox', { name: 'Learn by ear' }).check()
  await expect(page.getByText('Pause to repeat aloud')).toBeHidden()
  // Notes when the chanting itself is heard, not the ten seconds of silence that play while it is made ready.
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      Object.assign(window, { sound: this })
      this.addEventListener('timeupdate', () => { if (this.duration !== 10 && this.currentTime > 0) document.documentElement.dataset.heard ??= `${Math.round(performance.now())}` })
      return play.call(this)
    }
  })
  /** Says what the sound was doing when the test fails, because the pictures cannot be opened everywhere. */
  const tell = async (error: unknown) => {
    console.log('Learning by ear:', await page.evaluate(() => {
      const { sound } = window as unknown as { sound?: HTMLAudioElement }
      const text = document.querySelector('.stage')?.textContent?.replace(/\s+/g, ' ')
      return JSON.stringify({ text, button: document.querySelector('.play button.main')?.getAttribute('aria-label'), time: sound?.currentTime, duration: sound?.duration, paused: sound?.paused, ended: sound?.ended, rate: sound?.playbackRate, ready: sound?.readyState, network: sound?.networkState, error: sound?.error?.message, buffered: sound?.buffered.length ? sound.buffered.end(0) : 0 })
    }))
    throw error
  }
  const tapped = await page.evaluate(() => performance.now())
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-heard', /\d/, { timeout: 10_000 }).catch(tell)
  const waited = Number(await page.locator('html').getAttribute('data-heard')) - tapped
  test.info().annotations.push({ type: 'time from the tap to the chanting', description: `${Math.round(waited)} ms` })
  console.log(`Learning by ear: ${Math.round(waited)} ms from the tap to the chanting`)
  // The half line is chanted at its real speed first.
  await expect(page.getByText('Your turn. Say the first half twice.')).toBeVisible({ timeout: 20_000 }).catch(tell)
  await page.goto('./#/drive')
  await page.getByRole('button', { name: 'End' }).click()
  await expect(page.getByText(/learning by ear/i)).toBeVisible()
})

test('on an iPhone ten verses share one sound that never ends, and the words still light up', async ({ page }) => {
  test.setTimeout(90_000)
  await page.addInitScript(() => {
    localStorage.setItem('shloka-path-device', 'iphone')
    const seen = { sources: [] as string[], ends: 0 }
    Object.assign(window, { seen })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (!seen.sources.length) this.addEventListener('ended', () => seen.ends++)
      if (seen.sources.at(-1) !== this.src) seen.sources.push(this.src)
      return play.call(this)
    }
  })
  await hurry(page)
  await chooseTen(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(place(page)).toHaveText('1 of 10')
  await expect(page.locator('.heard')).toBeVisible()
  await expect(place(page)).toHaveText('3 of 10', { timeout: 30_000 })
  // The word on the page belongs to the verse on the page.
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByTitle('Play from here').nth(2).click()
  await expect(place(page)).toHaveText('3 of 10')
  await expect(page.getByRole('region', { name: 'Now playing' }).locator('.heard')).toBeVisible()
  await expect(place(page)).toHaveText('10 of 10', { timeout: 60_000 })
  await expect(page.getByText('Finished.')).toBeVisible({ timeout: 20_000 })
  const seen = await page.evaluate(() => (window as unknown as { seen: { sources: string[]; ends: number } }).seen)
  // Silence while it loads, then the one long sound.
  expect(seen.sources).toHaveLength(2)
  expect(seen.ends).toBe(0)
})

test('a drone sounds under the chanting only when it is asked for, and stops with it', async ({ page }) => {
  await page.addInitScript(() => {
    const sounds = new Set<HTMLMediaElement>()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      sounds.add(this)
      return play.call(this)
    }
    Object.assign(window, { sounding: () => [...sounds].filter((sound) => !sound.paused && sound.currentTime > 0).length })
  })
  const sounding = () => page.evaluate(() => (window as unknown as { sounding: () => number }).sounding())
  await page.goto('./#/listen/vsn-names-1')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(sounding).toBe(1)
  await openChoices(page)
  const drone = page.getByRole('checkbox', { name: 'Soft drone under the chanting' })
  await expect(drone).not.toBeChecked()
  await drone.check()
  await expect.poll(sounding).toBe(2)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect.poll(sounding).toBe(0)
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect.poll(sounding).toBe(2)
  await page.reload()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(sounding).toBe(2)
  await openDrive(page)
  await page.getByRole('button', { name: 'End' }).click()
  await expect(page.getByText(/with a soft drone/)).toBeVisible()
  expect(await sounding()).toBe(0)
})

test('the meaning is read after each verse only when it is asked for, and then the next verse follows', async ({ page }) => {
  await page.addInitScript(() => {
    const said: string[] = []
    class Utterance {
      volume = 1
      lang = ''
      onstart?: () => void
      onend?: () => void
      constructor(public text: string) {}
    }
    const speech = {
      getVoices: () => [{ lang: 'en-IN', default: true, localService: true }],
      cancel: () => {},
      speak: (words: Utterance) => {
        if (words.volume) said.push(words.text)
        setTimeout(() => words.onstart?.(), 20)
        setTimeout(() => words.onend?.(), 200)
      },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: speech })
    Object.assign(window, { SpeechSynthesisUtterance: Utterance, said })
  })
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said)
  await hurry(page)
  await chooseTen(page)
  const tick = page.getByRole('checkbox', { name: 'Read the meaning aloud after each verse' })
  await expect(tick).not.toBeChecked()
  await tick.check()
  await expect(page.getByText('On a phone or tablet this voice stops when the screen is off.')).toBeVisible()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(place(page)).toHaveText('3 of 10', { timeout: 30_000 })
  const heard = await said()
  expect(heard.length).toBeGreaterThanOrEqual(2)
  expect(heard.join(' ')).toMatch(/[a-z]{3}.*\./)
  await tick.uncheck()
  const before = (await said()).length
  await expect(place(page)).toHaveText('5 of 10', { timeout: 30_000 })
  expect(await said()).toHaveLength(before)
})

test('says so when the device has no voice for the chosen language', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('shloka-path-settings', JSON.stringify({ meanings: 'or' }))
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'en-US', default: true, localService: true }], cancel: () => {}, speak: () => {} } })
  })
  await page.goto('./#/listen/now')
  await openChoices(page)
  await expect(page.getByText('This device has no voice for ଓଡ଼ିଆ')).toBeVisible()
})
