import { expect, test, type Page } from '@playwright/test'
import { toWav } from '../../app/coach/audio.ts'

/** A pretend microphone that hears short bursts of tone, like lines with a breath between them. */
const pretendMicrophone = (page: Page) =>
  page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext()
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      const out = audio.createMediaStreamDestination()
      for (let n = 0; n < 40; n++) {
        gain.gain.setValueAtTime(0.5, audio.currentTime + n)
        gain.gain.setValueAtTime(0, audio.currentTime + n + 0.7)
      }
      tone.connect(gain).connect(out)
      tone.start()
      return out.stream
    }
  })

async function record(page: Page) {
  await page.getByRole('button', { name: /^Record/ }).click()
  await page.waitForTimeout(100)
  await expect(page.getByText('Recording line 1 of 2.')).toBeVisible()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Next line' }).click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByText('Saved on this device.')).toBeVisible()
}

test('a recorded verse plays in place of the computer voice, and can be saved, deleted and brought back', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a page pretend to be a microphone.')
  await pretendMicrophone(page)
  await page.goto('./#/verse/vsn-names-1')
  await page.getByRole('link', { name: 'Record this verse' }).click()
  await page.getByLabel('Whose voice is it?').fill('Grandmother')
  await record(page)
  await page.getByRole('button', { name: 'Hear it' }).click()
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible()

  // It is still there after a reload, and Listen plays it and says whose voice it is.
  await page.goto('./#/listen/vsn-names-1')
  await page.reload()
  await expect(page.getByText('In the voice “Grandmother”')).toBeVisible()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByTestId('place')).toHaveText('1 of 1')
  await expect(page.getByText('Finished.')).toBeVisible({ timeout: 15_000 })
  await page.getByText('Choose what and how it plays').click()
  await page.getByRole('combobox', { name: 'Voice', exact: true }).selectOption('Computer voice')
  await expect(page.getByText('In the voice “Grandmother”')).toBeHidden()

  await page.getByRole('link', { name: 'Your voices' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save Grandmother to a file' }).click()
  const file = await (await download).path()
  await page.getByRole('button', { name: 'Delete Grandmother' }).click()
  await page.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByText('Grandmother was deleted')).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await page.getByLabel('Voice file').setInputFiles(file)
  await expect(page.getByText('Grandmother was added, with 1 verse.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Grandmother, 1 verse' })).toBeChecked()
})

test('a second person and a second try do not mix up the recordings', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a page pretend to be a microphone.')
  await pretendMicrophone(page)
  await page.goto('./#/voice/vsn-names-2')
  await record(page)
  await record(page)
  await page.getByLabel('Whose voice is it?').selectOption('Someone else')
  await page.getByLabel('Their name').fill('Teacher')
  await record(page)
  await page.getByRole('link', { name: 'Your voices' }).click()
  await expect(page.getByRole('radio', { name: 'My voice, 1 verse' })).not.toBeChecked()
  await expect(page.getByRole('radio', { name: 'Teacher, 1 verse' })).toBeChecked()
})

test('a blocked microphone is explained', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'))
  })
  await page.goto('./#/voice/vsn-names-2')
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await expect(page.getByText('The microphone is blocked.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeEnabled()
})

test('one long recording is cut into verses by a tap at each line', async ({ page }) => {
  // Five lines of two seconds with half a second of silence after each: two verses, and one line of a third.
  const rate = 16000
  const samples = new Float32Array(12.5 * rate).map((_, i) => ((i / rate) % 2.5 < 2 ? 0.4 * Math.sin(i / 12) : 0))
  await page.goto('./#/voice/vsn-names-3/file')
  await page.getByLabel(/Choose a recording/).setInputFiles({ name: 'chant.wav', mimeType: 'audio/wav', buffer: Buffer.from(toWav(samples)) })
  const audio = page.locator('audio')
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.duration)).toBeCloseTo(12.5, 0)
  const tap = async (time: number, name: string) => {
    await audio.evaluate((element: HTMLAudioElement, time) => {
      element.pause()
      element.currentTime = time
    }, time)
    await page.getByRole('button', { name }).click()
  }
  await tap(0, 'Verse 3 starts now')
  await tap(2.6, 'Line 2 starts now')
  await tap(4, 'Verse 4 starts now')
  await expect(page.getByRole('heading', { name: 'Verse 4' })).toBeVisible()
  await page.getByRole('button', { name: 'Take back the last tap' }).click()
  await expect(page.getByRole('heading', { name: 'Verse 3' })).toBeVisible()
  await tap(5.1, 'Verse 4 starts now')
  await tap(7.6, 'Line 2 starts now')
  await tap(10.1, 'Verse 5 starts now')
  await page.getByRole('button', { name: 'Stop here and save' }).click()
  await expect(page.getByText('2 verses were saved on this device.')).toBeVisible()
  await page.getByRole('link', { name: 'Hear it in Listen' }).click()
  await expect(page.getByText('In the voice “My voice”')).toBeVisible()
})
