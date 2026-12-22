import { latest, readCheckFile, same, type CheckFile, type Decision, type Item } from './model'

const KEY = 'shloka-path-checks'

export interface Invitation {
  ids: string[]
  /** Such as "Viṣṇu Sahasranāma, word breaks". */
  about: string
  at: string
}
/** One checker's answer to an item. */
export interface Opinion {
  who: string
  decision: Decision
}
interface Saved {
  invitations: Invitation[]
  files: CheckFile[]
}

/** The sets Somesh has sent out and what came back. None of it counts until Somesh answers the item too. */
export class Checks {
  invitations = $state.raw<Invitation[]>([])
  files = $state.raw<CheckFile[]>([])
  problem = $state('')

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
      this.invitations = saved.invitations ?? []
      this.files = (saved.files ?? []).map((file) => readCheckFile(JSON.stringify(file)))
    } catch (error) {
      this.problem = `The checkers' answers on this device could not be read. ${(error as Error).message}`
    }
  }

  invite(invitation: Invitation): void {
    this.#save([...this.invitations, invitation], this.files)
  }

  /** Adds a checker's file. A second file from the same person adds to the first. */
  add(text: string): CheckFile {
    const file = readCheckFile(text)
    const before = this.files.find(({ by }) => by === file.by)
    const decisions = [...latest([...(before?.decisions ?? []), ...file.decisions]).values()]
    this.#save(this.invitations, [...this.files.filter((other) => other !== before), { ...file, decisions }])
    return file
  }

  #opinions = $derived.by(() => {
    const all = new Map<string, Opinion[]>()
    this.files.forEach((file, i) => {
      const who = file.from ?? `Checker ${i + 1}`
      for (const decision of file.decisions) all.set(decision.id, [...(all.get(decision.id) ?? []), { who, decision }])
    })
    return all
  })

  /** What checkers said about an item as it reads now. */
  on(item: Item): Opinion[] {
    return (this.#opinions.get(item.id) ?? []).filter(({ decision }) => same(decision.seen, item.seen))
  }

  answeredIn(invitation: Invitation): number {
    return invitation.ids.filter((id) => this.#opinions.has(id)).length
  }

  #save(invitations: Invitation[], files: CheckFile[]): void {
    this.invitations = invitations
    this.files = files
    try {
      localStorage.setItem(KEY, JSON.stringify({ invitations, files } satisfies Saved))
      this.problem = ''
    } catch {
      this.problem = "This browser is not saving the checkers' answers. Keep their files."
    }
  }
}

/** Disagreements first, then corrections, then notes, then items that every checker found right. */
export function urgency(opinions: Opinion[]): number {
  const [first, ...others] = opinions.map(({ decision }) => decision)
  if (!first) return 4
  if (others.some((other) => other.verdict !== first.verdict || !same(other.correction, first.correction))) return 0
  return { correct: 1, redo: 2, approve: 3 }[first.verdict]
}
