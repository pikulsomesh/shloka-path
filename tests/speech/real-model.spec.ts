import { expect, test, type Page } from '@playwright/test'
import { createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { basename } from 'node:path'
import { modelFiles } from '../../app/coach/model-files.ts'

const cache = 'speech-model-cache/'
// Recording by Prathosh A P, CC BY 4.0. It says: parasparānukathanaṃ.
const sample = cache + 'sushrota-sample.wav'

/**
 * Serves the model from the workflow's saved copy, so each run does not download it again. It needs a real server:
 * Playwright's own way of answering requests closes the browser when a file is this large.
 */
async function serveModel(page: Page) {
  const host = createServer((request, response) => {
    response.setHeader('access-control-allow-origin', '*')
    createReadStream(cache + basename(request.url!)).pipe(response)
  })
  await new Promise<void>((resolve) => host.listen(0, () => resolve()))
  await page.addInitScript((model) => {
    globalThis.speechTestModel = model
  }, { ...modelFiles, baseUrl: `http://localhost:${(host.address() as AddressInfo).port}/` })
  return () => {
    host.closeAllConnections()
    host.close()
  }
}

test('the real model hears a real voice, and keeps it on the device', async ({ page, context }) => {
  const stop = await serveModel(page)
  const sent: string[] = []
  context.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await page.goto('./#/speech-test')
  await page.waitForURL(/isolated/)
  await page.getByRole('button', { name: 'Download the model' }).click()
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeEnabled({ timeout: 240_000 })
  await page.getByText('Use a sound file instead').click()
  await page.getByLabel('One line of chanting').setInputFiles(sample)

  // The sample is a different text, so the page must refuse to judge it, yet it must have heard the right words.
  await expect(page.getByText('could not be lined up with the text')).toBeVisible({ timeout: 60_000 })
  const { result, ms, seconds } = await page.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-speech-trial')!).takes['good-1-1'])
  const speed = await page.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-speech-speed')!))
  console.log('Speed on this machine:', JSON.stringify(speed.tried), 'cores:', await page.evaluate(() => navigator.hardwareConcurrency))
  expect(speed.tried.length).toBeGreaterThan(1)
  console.log(JSON.stringify({ readings: result.readings, ms, seconds }))
  const plain = result.readings.find((reading: { name: string }) => reading.name === 'plain').text
  expect(plain.replaceAll(' ', '')).toBe('परस्परानुकथनं')
  expect(sent).toEqual([])
  stop()
})

test('Check my chanting in Practise marks a well chanted line as right, and does not judge another line', async ({ page, context }) => {
  const stop = await serveModel(page)
  // The app's own chanting stands in for the learner, played into a pretend microphone.
  const clip = async (name: string) => {
    const answer = await fetch(`https://pikulsomesh.github.io/shloka-path/audio/${name}.mp3`)
    expect(answer.ok).toBe(true)
    return Buffer.from(await answer.arrayBuffer()).toString('base64')
  }
  const clips = { right: await clip('vsn-names-1-1'), other: await clip('vsn-names-1-2') }
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext()
      const bytes = Uint8Array.from(atob((globalThis as Record<string, unknown>).chanting as string), (letter) => letter.charCodeAt(0))
      const voice = new AudioBufferSourceNode(audio, { buffer: await audio.decodeAudioData(bytes.buffer) })
      const out = audio.createMediaStreamDestination()
      voice.connect(out)
      // The page needs a moment to start recording.
      voice.start(audio.currentTime + 1)
      voice.onended = () => ((globalThis as Record<string, unknown>).chanted = true)
      return out.stream
    }
  })
  const sent: string[] = []
  context.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await page.goto('./#/practise/vsn-names-1/check')
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  const chant = async (sound: string, button: string) => {
    await page.evaluate((chanting) => Object.assign(globalThis, { chanting, chanted: false }), sound)
    await page.getByRole('button', { name: button }).click({ timeout: 240_000 })
    await page.waitForFunction(() => (globalThis as Record<string, unknown>).chanted, null, { timeout: 60_000 })
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Stop and check' }).click()
  }

  await chant(clips.right, 'Chant this line')
  await expect(page.locator('[data-verdict]').first()).toBeVisible({ timeout: 60_000 })
  const verdicts = await page.locator('[data-verdict]').evaluateAll((all) => all.map((one) => `${one.textContent!.trim()} ${(one as HTMLElement).dataset.verdict}`))
  console.log(verdicts.join(', '))
  await expect(page.getByText('Well chanted.')).toBeVisible()

  await chant(clips.other, 'Chant it again')
  await expect(page.getByText('That did not sound like this line')).toBeVisible({ timeout: 60_000 })
  expect(sent).toEqual([])
  stop()
})
