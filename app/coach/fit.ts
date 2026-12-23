// Which setup of the listening model suits this device. docs/devices/speech.md gives the reasons.
import type { Device } from '../lib/device.ts'

export interface Fit {
  level: 'good' | 'risky' | 'no'
  /** "measure" times the model with several threads, which loads it several times. "one" loads it once, on one thread. */
  threads: 'measure' | 'one'
  /** Why it is not a plain yes. */
  reason?: 'little' | 'died' | 'maybe-little' | 'apple' | 'unknown' | 'unsaid'
  /** For the person who tries the trial page. Empty when there is nothing to say. */
  advice: string
}

const ELSEWHERE = 'Everything else in the app works here. For speech checking, use a computer, or a phone or tablet with 8 GB of memory.'

/** `memory` is navigator.deviceMemory in GB, which only Chrome and browsers built on it report. */
export function fitOf({ system }: Pick<Device, 'system'>, memory: number | undefined, diedBefore: boolean): Fit {
  if (memory !== undefined && memory <= 2) {
    return { level: 'no', threads: 'one', reason: 'little', advice: `The model needs about 1 GB of free memory, and this device has about ${memory} GB in all. ${ELSEWHERE}` }
  }
  if (diedBefore) {
    return { level: 'no', threads: 'one', reason: 'died', advice: `Last time, this page closed while the model was starting, so this device probably has too little free memory. ${ELSEWHERE}` }
  }
  if (memory !== undefined && memory <= 4) {
    return { level: 'risky', threads: 'one', reason: 'maybe-little', advice: `This device has about ${memory} GB of memory, which may not be enough. Close other apps and tabs first.` }
  }
  if (system === 'iphone' || system === 'ipad') {
    return {
      level: 'risky',
      threads: 'one',
      reason: 'apple',
      advice: 'iPhones and iPads give each page little memory, so the model may not start. If the page closes or reloads by itself, this device cannot run it.',
    }
  }
  if (system === 'unknown') {
    return { level: 'risky', threads: 'one', reason: 'unknown', advice: 'The app does not recognise this device, so the model may not start. Settings lets you say what it is.' }
  }
  if (memory === undefined && system === 'android') {
    return { level: 'risky', threads: 'one', reason: 'unsaid', advice: 'This browser does not say how much memory the device has. Chrome does, and runs the model faster.' }
  }
  return { level: 'good', threads: 'measure', advice: '' }
}

const STARTING = 'shloka-path-speech-starting'
const clear = () => localStorage.removeItem(STARTING)

/** Leaves a mark that is only still there next time if the page was shut down by the device, not by the person. */
export function markStart(): () => void {
  try {
    localStorage.setItem(STARTING, '1')
  } catch {
    return () => {}
  }
  addEventListener('pagehide', clear)
  return () => {
    clear()
    removeEventListener('pagehide', clear)
  }
}

export function diedWhileStarting(): boolean {
  try {
    return localStorage.getItem(STARTING) !== null
  } catch {
    return false
  }
}
export const forgetDeath = clear
