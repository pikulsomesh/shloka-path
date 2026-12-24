/** Letter is the usual sheet in these places. Everywhere else it is A4. */
const LETTER = new Set(['US', 'CA', 'MX', 'PH'])
export const fullSheet = (): 'a4' | 'letter' => {
  try {
    return LETTER.has(new Intl.Locale(navigator.language).region ?? '') ? 'letter' : 'a4'
  } catch {
    return 'a4'
  }
}
