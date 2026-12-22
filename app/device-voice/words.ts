import { t } from '../lib/labels'
import type { Trouble } from './device-voice.svelte'

export const megabytes = (bytes: number): string => String(Math.round(bytes / 1e6))

/** What went wrong, and what the listener can do. */
export function troubleText(trouble: Trouble): string {
  if (trouble === 'connection') return t('The voice could not be downloaded. Check your connection and try again.')
  if (trouble === 'damaged') return t('The voice arrived damaged, so it was not kept. Please try again.')
  if (trouble === 'space') return t('There is not enough free space on this device for the voice.')
  if (trouble === 'browser') return t('This browser cannot run the voice. Chrome or Edge on a recent computer or Android phone can.')
  if (trouble === 'start') return t('The voice could not start. This device may be short of memory. Close other tabs and try again.')
  return t('The voice could not make this chanting. Please try again.')
}

/** Said only where the listener will have to wait. */
export function paceText(pace: number | undefined): string {
  if (pace === undefined || pace <= 1.1) return ''
  return t`This device needs about ${Math.round(pace * 10)} seconds to make 10 seconds of chanting, so there are waits between new verses. A verse it has made before plays at once.`
}
