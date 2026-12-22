/** Notes on a long book are written in its book.json. They are translated one sentence at a time, because many say the same. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[\p{Ll}\d)][.?!]”?) (?=[\p{Lu}\d“])/u)

const NUMBER = String.raw`\d+(?:\.\d+)*[a-e]?`
const NUMBERS = new RegExp(String.raw`\b${NUMBER}(?:(?: to |, | and (?:from )?)${NUMBER})*\b`, 'g')

/** "from 46 to 48" and "from 5 to 8" are one sentence to translate: "from {1}". The numbers come back in the reader's words. */
export function withoutNumbers(sentence: string): { label: string; numbers: string[] } {
  const numbers: string[] = []
  return { label: sentence.replace(NUMBERS, (found) => `{${numbers.push(found)}}`), numbers }
}

/** "Dohas 1 to 10", "Book 5" and "Rāsa Pañcādhyāyī 3" are a name with a number behind it. */
export function withoutLastNumber(name: string): { label: string; numbers: string } | undefined {
  const [, label, numbers] = /^(\D+) (\d+(?: to \d+)?)$/.exec(name) ?? []
  return label && numbers ? { label: `${label} {1}`, numbers } : undefined
}
