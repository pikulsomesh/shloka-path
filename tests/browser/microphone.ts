import type { Page } from '@playwright/test'

/**
 * A pretend microphone that hands over exactly the sound set with chant(). The real sound thread is left out, because the
 * stand-in model only understands samples that nothing has shifted or smoothed.
 */
export async function pretendMicrophone(page: Page) {
  await page.addInitScript(() => {
    const Real = globalThis.AudioContext
    globalThis.AudioContext = class extends Real {
      constructor() {
        super({ sampleRate: 16000 })
      }
    }
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new Real()
      const tone = audio.createOscillator()
      const out = audio.createMediaStreamDestination()
      tone.connect(out)
      tone.start()
      return out.stream
    }
    const { addModule } = AudioWorklet.prototype
    AudioWorklet.prototype.addModule = function () {
      const code = `const sound = Float32Array.from(${JSON.stringify((globalThis as Record<string, unknown>).nextSound ?? [0])})
        registerProcessor('capture', class extends AudioWorkletProcessor {
          constructor() {
            super()
            this.port.postMessage(sound)
            this.port.onmessage = () => this.port.postMessage(null)
          }
          process() { return true }
        })`
      return addModule.call(this, URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    }
  })
}

export const chant = (page: Page, sound: Float32Array) =>
  page.evaluate((samples) => void ((globalThis as Record<string, unknown>).nextSound = samples), [...sound])
