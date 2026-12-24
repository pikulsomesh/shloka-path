import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { pick } from './letters'
import { tapWhenStill } from './taps'

test('opens, moves between pages and has no errors', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const foot = page.getByRole('navigation', { name: 'About this app' })
  await expect(foot.getByRole('link')).toHaveText(page.viewportSize()!.width < 400 ? ['About', 'Help', 'Credits', 'Settings'] : ['About', 'Help', 'Credits'])
  await page.locator('a[href="#/settings"]:visible').click()
  await foot.getByRole('link', { name: 'Credits' }).click()
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  await expect(page.getByText('Voice by Vāgdhenu')).toBeVisible()
  await page.goBack()
  await foot.getByRole('link', { name: 'About', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'About Śloka Path' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  expect(problems).toEqual([])
})

test('nothing is wider than the screen', async ({ page }) => {
  for (const name of ['today', 'read', 'settings', 'settings/sound', 'settings/device', 'settings/data', 'about-app', 'credits']) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(extra, name).toBeLessThanOrEqual(0)
  }
})

test('can be installed from its subfolder', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const address = new URL(href!, page.url())
  const manifest = await (await request.get(address.href)).json()
  expect(new URL(manifest.start_url, address).pathname).toBe('/shloka-path/')
  expect(new URL(manifest.scope, address).pathname).toBe('/shloka-path/')
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, address).href)
    expect(response.headers()['content-type'], icon.src).toContain('image/')
  }
})

test('the menu has five entries that stay on one row, and names each page', async ({ page }) => {
  await page.goto('./')
  const entries = page.getByRole('navigation', { name: 'Main' }).getByRole('link')
  await expect(entries).toHaveText(['Home', 'Library', 'Read', 'Listen', 'Practise'])
  const { width, height } = page.viewportSize()!
  for (const size of [320, 360, 412, width]) {
    await page.setViewportSize({ width: size, height })
    const tops = await entries.evaluateAll((all) => new Set(all.map((each) => each.getBoundingClientRect().top)).size)
    expect(tops, `${size} px`).toBe(1)
  }
  await entries.nth(2).click()
  await expect(page).toHaveTitle('Read · Shloka Path')
  await expect(entries.nth(2)).toHaveAttribute('aria-current', 'page')
  await page.goto('./#/ekadashi/read')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(entries).toHaveCount(0)
})

test('every page changes language, script and colours, and opens Settings', async ({ page }) => {
  await page.goto('./#/credits')
  const top = page.getByRole('banner')
  await pick(page, top, { letters: 'తెలుగు' })
  await expect(page.locator('html')).toHaveAttribute('data-script', 'telugu')
  expect((await top.getByRole('button', { name: 'Dark colours' }).boundingBox())!.height).toBeGreaterThanOrEqual(44) // As tall as a finger needs.
  await top.getByRole('button', { name: 'Dark colours' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await top.getByRole('button', { name: 'Light colours' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  // A phone narrower than 400 pixels has no room for the gear, and Settings is at the foot of the page.
  await (page.viewportSize()!.width < 400 ? page.getByRole('contentinfo') : top).getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await pick(page, top, { language: 'ଓଡ଼ିଆ' })
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
})

test('"Aa" makes language and letters one choice, and shows what each of them changes', async ({ page }) => {
  await page.goto('./#/read')
  const top = page.getByRole('banner')
  await top.getByRole('button', { name: 'Language and letters' }).click()
  await expect(page.getByRole('dialog', { name: 'Language and letters' })).toBeVisible()
  const panel = page.locator('dialog[open]') // Its name changes with the language.
  const languages = panel.getByRole('group').first()
  await expect(languages.getByRole('button')).toHaveText(['English', 'हिन्दी', 'ଓଡ଼ିଆ', 'বাংলা', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'தமிழ்', 'తెలుగు'])
  const [verse, meaning] = [panel.locator('dd').first(), panel.locator('dd').last()]
  await expect(verse).toHaveText('oṃ namo bhagavate vāsudevāya')
  // One tap is enough for most people: the verses come in the letters of the language.
  await languages.getByRole('button', { name: 'ଓଡ଼ିଆ' }).click()
  await expect(verse).toHaveText(/^[\u0b00-\u0b7f\s]+$/)
  await expect(meaning).toHaveText(/[\u0b00-\u0b7f]/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
  await languages.getByRole('button', { name: 'English' }).click()
  await expect(verse).toHaveText('oṃ namo bhagavate vāsudevāya')
  // English with Odia letters. English was tapped, so it stays, and the panel says so.
  await expect(panel.getByRole('button', { name: 'English letters' })).toBeHidden()
  await panel.getByText('Verses in other letters').click()
  await expect(panel).toContainText('the meaning stays in the language you chose')
  await tapWhenStill(panel.getByRole('group', { name: 'Letters of the verses' }).getByRole('button', { name: 'ଓଡ଼ିଆ' }))
  await expect(verse).toHaveText(/^[\u0b00-\u0b7f\s]+$/)
  await expect(meaning).toHaveText('I bow to the Lord, Vāsudeva.')
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-script', 'odia')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('letters bring the meaning in their language while none is chosen, the panel says so, and English brings it back', async ({ page }) => {
  await page.goto('./#/credits')
  await page.getByRole('banner').getByRole('button', { name: 'Language and letters' }).click()
  const panel = page.locator('dialog[open]')
  await panel.getByText('Verses in other letters').click()
  await expect(panel).toContainText('To keep it in English, tap English above.')
  await tapWhenStill(panel.getByRole('group', { name: 'Letters of the verses' }).getByRole('button', { name: 'ଓଡ଼ିଆ' }))
  await expect(panel.locator('dd').last()).toHaveText(/[\u0b00-\u0b7f]/)
  await panel.getByRole('button', { name: 'English', exact: true }).click()
  await expect(panel.locator('dd').last()).toHaveText('I bow to the Lord, Vāsudeva.')
  await expect(panel.locator('dd').first()).toHaveText(/^[\u0b00-\u0b7f\s]+$/)
})

test('the panel behind "Aa" shows all of its languages, however low the button stands', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 })
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'scroll' })))
  await page.goto('./#/read/text/vsn')
  const button = page.getByRole('main').getByRole('button', { name: 'Language and letters' })
  await button.click()
  const panel = page.locator('dialog[open]')
  await expect.poll(() => panel.evaluate((box) => box.scrollHeight - box.clientHeight)).toBeLessThanOrEqual(0)
  const box = (await panel.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(915)
  await page.keyboard.press('Escape')
  // The smallest phones have a narrower button, and the panel keeps its width.
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./#/credits')
  await page.getByRole('banner').getByRole('button', { name: 'Language and letters' }).click()
  expect((await panel.boundingBox())!.width).toBeGreaterThan(280)
})

for (const signedIn of [false, true]) test(`the name of the app follows the language, and leaves room for the bar when signed ${signedIn ? 'in' : 'out'}`, async ({ page }) => {
  await page.route(/assets\/firebase/, (route) => route.abort())
  if (signedIn) await page.addInitScript(() => localStorage.setItem('shloka-path-sync', JSON.stringify({ uid: 'x', signedIn: true, joined: true })))
  await page.goto('./#/credits')
  const name = page.getByRole('banner').locator('.site-name')
  await expect(name).toHaveText('Śloka Path')
  expect(await page.evaluate(() => document.fonts.load("700 20px 'Cinzel Name'", 'Śloka Path').then((all) => all.length))).toBe(1)
  for (const [language, own] of [['हिन्दी', 'श्लोक पथ'], ['ଓଡ଼ିଆ', 'ଶ୍ଳୋକ ପଥ'], ['বাংলা', 'শ্লোক পথ'], ['ગુજરાતી', 'શ્લોક પથ'], ['ಕನ್ನಡ', 'ಶ್ಲೋಕ ಪಥ'], ['മലയാളം', 'ശ്ലോക പഥം'], ['தமிழ்', 'சுலோகப் பாதை'], ['తెలుగు', 'శ్లోక పథం'], ['English', 'Śloka Path']] as const) {
    await page.setViewportSize({ width: 412, height: 800 })
    await pick(page, page.getByRole('banner'), { language })
    await expect(name).toHaveText(own)
    await page.evaluate(() => document.fonts.ready)
    // The smallest phones may need a second row for somebody who is signed in.
    for (const width of [...(signedIn ? [] : [320]), 360, 393, 412, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const [text, button] = [(await name.boundingBox())!, (await page.locator('header .aa').boundingBox())!]
      expect(Math.abs(text.y + text.height / 2 - button.y - button.height / 2), `${language} at ${width}`).toBeLessThan(6)
      expect(text.x + text.width, `${language} at ${width}`).toBeLessThanOrEqual(button.x)
    }
  }
})

test('a list box keeps its arrow away from the edge, in both colours', async ({ page }) => {
  await page.goto('./#/settings')
  const box = page.getByRole('main').getByLabel('Language')
  const look = () => box.evaluate((select) => { const { backgroundImage, paddingRight, appearance } = getComputedStyle(select); return { backgroundImage, room: parseFloat(paddingRight), appearance } })
  const light = await look()
  expect(light).toMatchObject({ appearance: 'none', backgroundImage: expect.stringContaining('svg') })
  expect(light.room).toBeGreaterThan(36)
  await page.getByRole('radio', { name: 'Dark' }).check()
  expect((await look()).backgroundImage).not.toBe(light.backgroundImage)
})

test('Settings has four short parts, each at its own address', async ({ page }) => {
  await page.goto('./#/settings')
  const parts = page.getByRole('navigation', { name: 'Parts of Settings' })
  for (const [name, address, heading] of [['Sound and offline', 'sound', 'Offline use'], ['City and device', 'device', 'City'], ['Your data', 'data', 'Your progress'], ['Reading', '', 'Look']] as const) {
    await parts.getByRole('link', { name }).click()
    await expect(page).toHaveURL(new RegExp(`#/settings/?${address}$`))
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    await expect(parts.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
  }
  await page.goto('./#/settings/marks')
  await expect(page.getByRole('group', { name: /Reading marks/ })).toBeVisible()
})

test('the first key press offers to skip the menu', async ({ page, browserName }) => {
  await page.goto('./#/credits')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Safari on a Mac stops at buttons and links only with Option, unless its settings say otherwise.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(page.getByRole('button', { name: 'Skip to the page' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page).toHaveURL(/#\/credits$/)
})

test('Read, Listen and Practise can each be opened from Home, without the others', async ({ page }) => {
  for (const [name, title] of [['Read', 'Read'], ['Listen', 'Listen'], ['Practise', 'Practise']] as const) {
    await page.goto('./')
    await page.getByRole('navigation', { name: 'Ways to begin' }).getByRole('link', { name: new RegExp(`^${name}`) }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  }
})

test('Read, Listen and Practise look like one set, with the drawings of the menu', async ({ page }) => {
  // On this width the three stand side by side, and their lines wrap differently.
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.goto('./')
  const cards = page.getByRole('navigation', { name: 'Ways to begin' }).locator('.card')
  await expect(cards).toHaveCount(3)
  await page.evaluate(() => document.fonts.ready)
  // Where the drawing, the title and the line below it stand inside each card.
  const [read, listen, practise] = await cards.evaluateAll((all) => all.map((card) => {
    const box = card.getBoundingClientRect()
    const [sign, title, about] = [card.firstElementChild!, card.querySelector('strong')!, card.querySelector(':scope > span')!]
    const [signBox, titleBox, aboutBox] = [sign, title, about].map((part) => part.getBoundingClientRect())
    return {
      signCentre: Math.round(signBox!.left + signBox!.width / 2 - box.left),
      signOffCentre: Math.round(Math.abs(signBox!.top + signBox!.height / 2 - box.top - box.height / 2)),
      title: Math.round(titleBox!.left - box.left),
      about: Math.round(aboutBox!.left - box.left),
      titleTop: Math.round(titleBox!.top - box.top),
      colour: getComputedStyle(about).color,
    }
  }))
  expect(listen).toEqual(read)
  expect(practise).toEqual(read)
  for (const [i, route] of ['read', 'listen', 'practise'].entries()) {
    const drawing = await page.locator(`header a[href="#/${route}"] path, nav a[href="#/${route}"]:not(.card) path`).first().getAttribute('d')
    await expect(cards.nth(i).locator('path')).toHaveAttribute('d', drawing!)
  }
})

test('someone who only reads is taken back to their verse, not to a lesson', async ({ page }) => {
  await page.goto('./#/read/vsn-names-43')
  await expect(page.locator('#vsn-names-43')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toContain('vsn-names-43')
  await page.goto('./#/today')
  await page.getByRole('button', { name: 'Not now' }).click()
  await page.getByRole('link', { name: 'Continue reading: Verse 43' }).click()
  await expect(page.locator('#vsn-names-43')).toBeInViewport()
})

test('the script changes in one place wherever a verse is shown', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const [name, script, looks] of [
    ['read/text/vsn', 'देवनागरी', /[\u0900-\u097f]/], ['listen/now', 'ಕನ್ನಡ', /[\u0c80-\u0cff]/], ['ekadashi/read', 'తెలుగు', /[\u0c00-\u0c7f]/], ['practise/vsn-names-1', 'தமிழ்', /[\u0b80-\u0bff]/],
  ] as const) {
    await page.goto(`./#/${name}`)
    await page.reload() // Or the button of the page before is still there.
    await pick(page, page.locator('body'), { letters: script })
    await expect(page.getByRole('main').locator('[lang^="sa"]').first()).toContainText(looks)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
  }
})

test('the top of the page keeps to one row on a phone before our own letters arrive', async ({ page }) => {
  // One of the widest typefaces a device may show in the meantime.
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.documentElement.style.setProperty('--verse', "'DejaVu Serif'")))
  await page.goto('./#/settings')
  for (const width of [320, 360, 375, 384, 390, 393, 402, 412, 440]) {
    await page.setViewportSize({ width, height: 660 })
    expect(await page.getByRole('banner').evaluate((header) => header.getBoundingClientRect().height), `${width}`).toBeLessThan(60)
  }
})

for (const narrow of [false, true]) {
  test(`nothing in Settings moves under a finger while the page finds out what is saved${narrow ? ', on a narrow phone' : ''}`, async ({ page }) => {
    if (narrow) await page.setViewportSize({ width: 330, height: 640 }) // Here the count of the saved clips needs two rows.
    // Where each link and button first appears, and any that later stands somewhere else.
    await page.addInitScript(() => {
      const first = new Map<Element, number>()
      const moved = new Set<string>()
      Object.assign(globalThis, { moved })
      const look = () => {
        for (const each of document.querySelectorAll('main a, main button, main select')) {
          const top = Math.round(each.getBoundingClientRect().top + scrollY)
          const before = first.get(each)
          if (before === undefined) first.set(each, top)
          else if (Math.abs(top - before) > 2) moved.add(each.textContent!.trim().slice(0, 40))
        }
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    })
    await page.goto('./#/settings/sound')
    await expect(page.getByText('Checking what is saved')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Keeping your data' })).toBeVisible()
    await page.waitForTimeout(500)
    expect(await page.evaluate(() => [...(globalThis as unknown as { moved: Set<string> }).moved])).toEqual([])
  })
}

test('short notes do not break beside empty room', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1200, 'A narrow screen has no empty room.')
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Sign in or sign up' })).toBeVisible()
  const rows = (selector: string) =>
    page.locator(selector).evaluateAll((all) =>
      all.map((each) => Math.round(each.getBoundingClientRect().height / parseFloat(getComputedStyle(each).lineHeight))),
    )
  expect(await rows('section[aria-label="Start here"] :is(p, .account)')).toEqual([1, 1, 1, 1])
  // Text to read at length keeps short lines.
  await page.goto('./#/credits')
  await expect(page.getByRole('heading', { level: 1, name: 'Credits' })).toBeVisible()
  const widest = await page.locator('main p').evaluateAll((all) => Math.max(...all.map((each) => each.getBoundingClientRect().width)))
  expect(widest).toBeLessThanOrEqual(640)
})
