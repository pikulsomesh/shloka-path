<script lang="ts">
  import type { Line, Word } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import { markLine, type Piece } from './marks'

  interface Props {
    line: Line
    view: 'easy' | 'printed'
    metre: string
    /** How the line closes: a single bar, a double bar at the end of a verse, or nothing. */
    end?: '।' | '॥'
    /** Makes each word a button. */
    onpick?: (words: Word[]) => void
  }
  let { line, view, metre, end, onpick }: Props = $props()

  const quarters = $derived(markLine(line, view, metre, settings.script === 'devanagari'))
  const pick = (at: number) => onpick?.(line.words.filter((word) => word.at.includes(at)))

  const escape = (text: string) => text.replace(/[&<>]/g, (sign) => `&#${sign.charCodeAt(0)};`)

  /** The marks as plain HTML. A long page has thousands of them, and a component block for each is slow on a phone. */
  const html = ({ runs }: Piece) =>
    runs
      .map(({ roman, gap, long, changed }) => {
        if (gap) return '<span class="break">-</span><wbr>'
        const text = escape(show(roman))
        const marks = [long && 'long', changed && 'changed'].filter(Boolean).join(' ')
        return marks ? `<span class="${marks}">${text}</span>` : text
      })
      .join('')

  /** A word of a letter or two, which would be too narrow to tap. */
  const isShort = (piece: Piece) => piece.runs.reduce((length, run) => length + run.roman.length, 0) <= 3

  // The words are spans because a real button cannot wrap onto a second row like text.
  const word = (piece: Piece) =>
    `<span class="word${isShort(piece) ? ' short' : ''}" role="button" tabindex="0" data-at="${piece.at}">${html(piece)}</span>`

  /** One pair of listeners serves every word of the line. */
  function listen(element: HTMLElement) {
    const open = (event: Event) => {
      const at = (event.target as Element).closest<HTMLElement>('[data-at]')?.dataset.at
      if (at === undefined) return
      event.preventDefault()
      pick(Number(at))
    }
    const onkeydown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') open(event)
    }
    element.addEventListener('click', open)
    element.addEventListener('keydown', onkeydown)
  }
</script>

<!-- On a phone each quarter starts a new row, where the reader can breathe. Rows that
  wrap inside a quarter are indented, so the two cannot be confused. -->
<p {@attach onpick && listen} class={{ line: true, marked: settings.marks === 'on' }} data-script={settings.script} lang={settings.script === 'devanagari' ? 'sa' : 'sa-Latn'}>
  {#each quarters as pieces, q (q)}
    <span class="quarter"
      >{@html pieces.map(onpick ? word : html).join(' ')}{#if end && q === quarters.length - 1}<span class="danda" aria-hidden="true">&nbsp;{end}</span>{/if}</span
    >
  {/each}
</p>

<style>
  .line { max-width: none; margin: 0 0 0.35em; font-family: var(--verse); font-size: calc(var(--line-size, 1.45rem) * var(--scale)); line-height: 1.75; }
  .line[data-script='devanagari'] { font-family: var(--deva); line-height: 1.95; }
  .quarter { display: inline-block; max-width: 100%; margin-right: 0.35em; padding-left: 1em; text-indent: -1em; }
  .line :global(.word) { padding: 0.15rem 0; border-radius: 0.3rem; cursor: pointer; }
  .line :global(.short) { display: inline-block; min-width: 1.6rem; padding: 0; text-indent: 0; text-align: center; }
  .line :global(.short:first-child) { text-align: start; }
  @media (hover: hover) {
    .line :global(.word:hover) { background: var(--mark-wash); }
  }
  @media (max-width: 40rem) {
    .quarter { display: block; margin-right: 0; }
  }
  .line :global(.break) { color: var(--mark); font-weight: 700; padding: 0 0.06em; }
  .danda { color: var(--muted); font-family: var(--deva); }
  .marked :global(.long) { text-decoration: underline; text-decoration-color: var(--muted); text-decoration-thickness: 0.07em; text-underline-offset: 0.22em; text-decoration-skip-ink: none; }
  .marked[data-script='devanagari'] :global(.long) { text-underline-offset: 0.42em; }
  .marked :global(.changed) { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  @media (forced-colors: active) {
    .marked :global(.changed) { outline: 1px solid; }
  }
</style>
