import { applyDecisions, latest, queue, readReviewFile, reviewFile, labels, type Content, type Decision, type Item } from './model'

const KEY = 'shloka-path-review'

/** Answers given on this device, on top of those already recorded in the content. */
export class ReviewStore {
  #content: Content
  #record: Decision[]
  answers = $state.raw<Decision[]>([])
  problem = $state('')

  constructor(content: Content, record: Decision[]) {
    this.#content = content
    this.#record = record
    try {
      const saved = localStorage.getItem(KEY)
      // An answer leaves this device's list once the site itself records it.
      if (saved) this.answers = readReviewFile(saved).filter((answer) => !this.#isRecorded(answer))
    } catch (error) {
      this.problem = `Earlier answers on this device could not be read. ${(error as Error).message}`
    }
  }

  outcome = $derived.by(() => applyDecisions(this.#content, this.answers))
  /** The content with this device's corrections in place. */
  content = $derived.by((): Content => ({ ...this.#content, verses: this.outcome.verses, meanings: this.outcome.meanings }))
  #all = $derived.by(() => [...this.#record, ...this.outcome.accepted])
  queue = $derived.by(() => queue(this.content, this.#all))
  approvedVerses = $derived.by(() => [...labels(this.content, this.#all).values()].filter((label) => label.breaks === 'approved').length)

  #isRecorded(answer: Decision): boolean {
    const recorded = latest(this.#record).get(answer.id)
    return !!recorded && Date.parse(recorded.at) >= Date.parse(answer.at)
  }

  answer(item: Item, answer: Pick<Decision, 'verdict' | 'correction' | 'choice' | 'note'>): void {
    // The outcome keeps one answer per item, so a second correction has to start from the first one's result.
    this.#save([...this.answers.filter(({ id }) => id !== item.id), { id: item.id, seen: item.seen, at: new Date().toISOString(), ...answer }])
  }

  undo(): Decision | undefined {
    const last = this.answers.at(-1)
    if (last) this.#save(this.answers.slice(0, -1))
    return last
  }

  /** Adds the answers from another device's file. */
  add(text: string): number {
    const before = this.answers.length
    const merged = [...latest([...this.answers, ...readReviewFile(text)]).values()].filter((answer) => !this.#isRecorded(answer))
    this.#save(merged.sort((a, b) => Date.parse(a.at) - Date.parse(b.at)))
    return this.answers.length - before
  }

  exportText(): string {
    return `${JSON.stringify(reviewFile(this.answers), null, 2)}\n`
  }

  #save(answers: Decision[]): void {
    this.answers = answers
    try {
      localStorage.setItem(KEY, JSON.stringify(reviewFile(answers)))
      this.problem = ''
    } catch {
      this.problem = 'This browser is not saving your answers. Save a review file before you close the page.'
    }
  }
}
