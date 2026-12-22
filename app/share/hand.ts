import { t } from '../lib/labels'

/** Whether this browser can hand something to another app. */
export const canShare = typeof navigator.share === 'function'

/** Opens the device's own share sheet. Gives back what to tell the reader, which is nothing when it went well. */
export async function hand(data: ShareData): Promise<string> {
  try {
    await navigator.share(data)
  } catch (error) {
    // Closing the share sheet is not a failure.
    if (!(error instanceof DOMException && error.name === 'AbortError')) return t('It could not be shared. Try again.')
  }
  return ''
}

/** Copies text. Gives back what to tell the reader. */
export async function copy(text: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(text)
    return t('Copied.')
  } catch {
    return t('This browser did not let the app copy.')
  }
}
