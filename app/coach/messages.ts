/** What a learner reads when recording fails. Shown with t(). */
export const MESSAGES = {
  insecure: 'The microphone only works on a secure page. Open this page with an address that starts with https://.',
  unsupported: 'This browser cannot record sound. Update it, or open this page in Safari on an iPhone or Chrome on Android.',
  denied:
    'The microphone is blocked. Allow the microphone for this site in your browser settings, and for the browser in your phone settings. Then reload the page.',
  'no-microphone': 'No microphone was found. Connect one, or use a phone, and try again.',
  busy: 'The microphone could not be opened. Another app may be using it. End any call, close other apps that record, and try again.',
  'already-recording': 'A recording is already running. Stop it before you start another.',
  'not-recording': 'Nothing is being recorded. Tap record first.',
  interrupted: 'The recording was interrupted, so it was not kept. Stay on this page while you chant, and record again.',
  cancelled: 'The recording was cancelled.',
  failed: 'The recording did not work. Reload the page and try again.',
} as const

/** What a learner reads when the listening model does not work. Shown with t(). */
export const LISTENING = {
  connection: 'The listening model could not be downloaded. Check your connection and try again.',
  damaged: 'The listening model arrived damaged, so it was not kept. Please try again.',
  start: 'The listening model could not start. This device may be short of memory. Close other tabs and try again.',
  listen: 'The listening model could not work through this recording. Please try again.',
  space: 'There is not enough free space on this device for the download.',
  run: 'The listening model could not run on this device. Please try again.',
} as const

/** Why a recording cannot be judged. Shown with t(). */
export const TAKE = {
  'too-short': 'That was too short to check. Record the whole line.',
  'too-long': 'That was longer than 30 seconds. Record one line at a time.',
  silent: 'No voice was heard. Hold the phone closer and record again.',
  damaged: 'That sound could not be read. Record it again.',
} as const
