import type { Fit } from '../coach/fit'
import { t } from '../lib/labels'
import type { Tip } from './tips'

/** How to say it better. Nothing when all the page can say is what it heard. */
export function tipText(tip: Tip): string {
  if (tip === 'hold') return t('Hold the vowel longer, for two beats.')
  if (tip === 'short') return t('Keep the vowel short, one beat.')
  if (tip === 'breath') return t('Let out a puff of breath with the consonant.')
  if (tip === 'no-breath') return t('Say the consonant without a puff of breath.')
  if (tip === 'visarga') return t('End it with a soft breath, like a light “h”.')
  if (tip === 'nasal') return t('Close it with the nasal sound at the end.')
  if (tip === 'ending') return t('Say the last consonant clearly too.')
  if (tip === 'palatal') return t('Say “sh” with the tongue flat, near the roof of the mouth.')
  if (tip === 'curled-hiss') return t('Say “sh” with the tip of the tongue curled back.')
  if (tip === 'plain-s') return t('Say a plain “s”, with the tongue near the teeth.')
  if (tip === 'curled') return t('Curl the tip of the tongue back.')
  if (tip === 'dental') return t('Touch the back of the teeth with the tip of the tongue.')
  return ''
}

/** What to know before a download that may be of no use on this device. */
export function fitText(reason: Fit['reason']): string {
  if (reason === 'died') return t('Last time the app closed while it was getting ready to listen, so this device may have too little free memory. You can practise without it as before, or close other apps and try again.')
  if (reason === 'maybe-little') return t('This device may have too little memory for it. Close other apps and tabs first.')
  if (reason === 'apple') return t('iPhones and iPads give each page little memory, so it may not start. If the page closes by itself, practise without it as before.')
  if (reason === 'unknown' || reason === 'unsaid') return t('This device may have too little memory for it. If it does not start, practise without it as before.')
  return ''
}
