// Runs on the sound thread. Collects raw samples and hands them to recorder.ts in blocks.
const BLOCK = 2048

class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Float32Array(BLOCK)
    this.used = 0
    this.done = false
    this.port.onmessage = () => {
      // Told to stop: send what is left, then say that nothing more follows.
      this.send()
      this.done = true
      this.port.postMessage(null)
    }
  }

  send() {
    if (this.used === 0) return
    const part = this.block.slice(0, this.used)
    this.used = 0
    this.port.postMessage(part, [part.buffer])
  }

  process(inputs) {
    const sound = inputs[0][0]
    if (this.done) return false
    if (!sound) return true
    let from = 0
    while (from < sound.length) {
      const count = Math.min(BLOCK - this.used, sound.length - from)
      this.block.set(sound.subarray(from, from + count), this.used)
      this.used += count
      from += count
      if (this.used === BLOCK) this.send()
    }
    return true
  }
}

registerProcessor('capture', Capture)
