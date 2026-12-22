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
