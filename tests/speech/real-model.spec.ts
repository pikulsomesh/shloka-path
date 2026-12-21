import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { modelFiles } from '../../app/coach/model-files.ts'

const cache = 'speech-model-cache/'
// Recording by Prathosh A P, CC BY 4.0. It says: parasparānukathanaṃ.
const sample = cache + 'sushrota-sample.wav'

test('the real model hears a real voice, and keeps it on the device', async ({ page, context }) => {
  // The files come from the workflow's saved copy, so each run does not download them again.
  await context.route(modelFiles.baseUrl + '*', (route) =>
    route.fulfill({ path: cache + new URL(route.request().url()).pathname.split('/').at(-1), headers: { 'access-control-allow-origin': '*' } }),
  )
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
})
