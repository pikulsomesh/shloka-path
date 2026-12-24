import type { Script } from '../lib/scripts'

/** The languages of the meanings. The key is the `lang` code and the folder in content/meanings. */
export const languages = {
  en: { name: 'English', own: '', script: 'roman' },
  hi: { name: 'Hindi', own: 'हिन्दी', script: 'devanagari' },
  or: { name: 'Odia', own: 'ଓଡ଼ିଆ', script: 'odia' },
  bn: { name: 'Bengali', own: 'বাংলা', script: 'bengali' },
  gu: { name: 'Gujarati', own: 'ગુજરાતી', script: 'gujarati' },
  kn: { name: 'Kannada', own: 'ಕನ್ನಡ', script: 'kannada' },
  ml: { name: 'Malayalam', own: 'മലയാളം', script: 'malayalam' },
  ta: { name: 'Tamil', own: 'தமிழ்', script: 'tamil' },
  te: { name: 'Telugu', own: 'తెలుగు', script: 'telugu' },
} as const satisfies Record<string, { name: string; own: string; script: Script }>

export type Language = keyof typeof languages
export type OtherLanguage = Exclude<Language, 'en'>

/** The language that a script belongs to. Roman and Devanagari are how Sanskrit is usually printed, so they say nothing about it. */
export function languageOfScript(script: Script): OtherLanguage | undefined {
  if (script === 'roman' || script === 'devanagari') return
  return (Object.keys(languages) as Language[]).find((code): code is OtherLanguage => languages[code].script === script)
}
