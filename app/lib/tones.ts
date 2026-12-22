/**
 * Tone marks of Vedic texts. Roman text holds them straight after the vowel, as Unicode's Vedic signs: ॒ for a low
 * syllable, ॑ for one that falls or rises and ᳚ for a long one of that kind. The nasal sign ꣳ or ꣴ of the Yajurveda
 * is kept as it is written too.
 */
const LOW = '\u0952'
const HIGH = '\u0951'
const LONG = '\u1cda'
const TONES = new RegExp(`[${LOW}${HIGH}${LONG}]`, 'g')
const YAJUR_NASAL = /[\ua8f3\ua8f4]/g

export const hasTones = (roman: string): boolean => roman.search(TONES) >= 0

/** The words without tone marks, for searching, comparing and reading without them. */
export const withoutTones = (roman: string): string => roman.replace(TONES, '')

/** The nasal sign as other books and scripts write it. */
export const plainNasal = (roman: string): string => roman.replace(YAJUR_NASAL, 'm\u0310')

const ROMAN: Record<string, string> = { [LOW]: '\u0331', [HIGH]: '\u030d', [LONG]: '\u030e' }

/** For reading in Roman letters: a line below a low vowel, and one or two strokes above the others. */
export const romanTones = (roman: string): string => plainNasal(roman).replace(TONES, (tone) => ROMAN[tone]!)

const DRAWN: Record<string, string> = { '\u0331': 'low', '\u030d': 'high', '\u030e': 'high-long' }

/** Wraps each Roman vowel that has a tone, so that the reader's style can draw the mark on it. Takes and gives HTML. */
export const drawTones = (html: string): string =>
  html.replace(/(ai|au|[aāiīuūṛṝḷeo])([\u0331\u030d\u030e])/g, (_, vowel: string, tone: string) => `<span class="${DRAWN[tone]}">${vowel}</span>`)

/** In Indian scripts a dot or visarga is typed before the tone mark of its syllable. Fonts expect that order. */
export const settleTones = (text: string): string =>
  text.replace(new RegExp(`([${LOW}${HIGH}${LONG}])([\\u0900-\\u0903\\ua8f3\\ua8f4]|[ঁ-ঃઁ-ઃଁ-ଃఁ-ఃಁ-ಃം-ഃ]|\\ua789)`, 'g'), '$2$1')
