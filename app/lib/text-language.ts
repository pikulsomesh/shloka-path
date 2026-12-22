import type { TextLanguage } from '../../content/types'
import { t } from './labels'

// labels
export const textLanguages: Record<TextLanguage, string> = {
  sa: 'Sanskrit',
  or: 'Odia',
  awa: 'Awadhi',
}

/** The name of a text's language, such as "Odia". Nothing for Sanskrit, which goes without saying here. */
export const languageName = (language: TextLanguage): string => (language === 'sa' ? '' : t(textLanguages[language]))
