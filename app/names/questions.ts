import type { Name } from '../../content/types'

/** content/questions/<text>.json */
export interface QuestionFile {
  text: string
  /** Changed to "approved" only when a person has read the kinds. */
  review: 'unreviewed' | 'approved'
  /** Names in one kind mean nearly the same, so they never stand in the same question. A name is in one kind only. */
  kinds: { id: string; about: string; names: number[] }[]
}

export interface Question {
  /** Choose the meaning of a name, or the name for a meaning. */
  way: 'meaning' | 'name'
  answer: Name
  /** The answer and two others, in the order they are shown. */
  options: Name[]
}

export const ROUND = 5
const OPTIONS = 3

let file: Promise<QuestionFile> | undefined

export async function loadQuestions(): Promise<QuestionFile> {
  file ??= import('../../content/questions/vsn.json').then((loaded) => loaded.default as QuestionFile)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next visit tries again.
    throw error
  }
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!]
  }
  return mixed
}

/**
 * Five questions about five names of different kinds. Names in `first` are asked before any others, and names in
 * `asked` only when nothing else is left.
 */
export function makeRound(
  { kinds }: QuestionFile, names: Name[], first: readonly number[] = [], asked: ReadonlySet<number> = new Set(), random = Math.random,
): Question[] {
  const kindOf = new Map(kinds.flatMap(({ id, names }) => names.map((n) => [n, id] as const)))
  const all = [...kindOf.keys()]

  /** Takes names in order, passing over any whose kind is already there. */
  const ofOtherKinds = (from: readonly number[], taken: readonly number[], count: number): number[] => {
    const chosen: number[] = []
    const used = new Set(taken.map((n) => kindOf.get(n)))
    for (const n of from) {
      if (chosen.length === count) break
      if (used.has(kindOf.get(n))) continue
      used.add(kindOf.get(n))
      chosen.push(n)
    }
    return chosen
  }

  const mixed = shuffle(all, random)
  const order = [...first, ...mixed.filter((n) => !asked.has(n)), ...mixed]
  return shuffle(ofOtherKinds(order, [], ROUND), random).map((n, i) => {
    const others = ofOtherKinds(shuffle(all, random), [n], OPTIONS - 1)
    return { way: i % 2 ? 'name' : 'meaning', answer: names[n - 1]!, options: shuffle([n, ...others], random).map((each) => names[each - 1]!) }
  })
}
