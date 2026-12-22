<script lang="ts">
  import type { Line, Word } from '../../content/types'
  import { chanting } from '../lib/chanting.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { markLine, runsToHtml, type Piece } from './marks'

  interface Props {
    line: Line
    view: 'easy' | 'printed'
    metre: string
    /** How the line closes: a single bar, a double bar at the end of a verse, or nothing. */
    end?: '' | '।' | '॥'
    /** Makes each word a button. */
    onpick?: (words: Word[]) => void
    /** Shows just this printed word, counted from 0, with the marks it has in the line. */
    only?: number
    /** Points out this printed word, and quietens the rest. */
    point?: number
  }
  let { line, view, metre, end, onpick, only, point }: Props = $props()

  const quarters = $derived.by(() => {
    const all = markLine(line, view, metre, settings.script)
    if (only === undefined) return all
    return all.map((pieces) => pieces.filter((piece) => piece.at === only)).filter((pieces) => pieces.length > 0)
  })
  const whole = $derived(only === undefined && point === undefined)
  /** While its verse is in the player, a tap on a word plays from there, unless the page has its own use for a tap. */
  const playable = $derived(whole && !onpick && chanting.lines.includes(line))
  const heard = $derived(whole && chanting.line === line)
  const pick = (at: number) => onpick?.(line.words.filter((word) => word.at.includes(at)))

  const html = (q: number, p: number) => runsToHtml(quarters, q, p, show)

  /** A word that can be a single letter or two in an Indian script, which would be too narrow to tap. */
  const isShort = (piece: Piece) => piece.runs.reduce((length, run) => length + run.roman.length, 0) <= 5

  // The words are spans because a real button cannot wrap onto a second row like text.
  function word(piece: Piece, q: number, p: number): string {
    const tip = onpick ? '' : ' title="Play from here"'
    if (onpick || playable) return `<span class="word${isShort(piece) ? ' short' : ''}" role="button" tabindex="0"${tip} data-at="${piece.at}">${html(q, p)}</span>`
    return piece.at === point ? `<strong>${html(q, p)}</strong>` : html(q, p)
  }

  const rows = $derived(quarters.map((pieces, q) => pieces.map((piece, p) => word(piece, q, p)).join(' ')))

  /** Lights up the word being chanted, or the whole line. It leaves the words in place, so that a tapped one keeps the focus. */
  function light(element: HTMLElement) {
    void rows // New words have to be lit again.
    const { word } = chanting
    for (const span of element.querySelectorAll<HTMLElement>('[data-at]')) {
      span.classList.toggle('heard', word === undefined || span.dataset.at === String(word))
    }
    return () => element.querySelectorAll('.heard').forEach((span) => span.classList.remove('heard'))
  }

  /** One pair of listeners serves every word of the line. */
  function listen(element: HTMLElement) {
    const open = (event: Event) => {
      const at = (event.target as Element).closest<HTMLElement>('[data-at]')?.dataset.at
      if (at === undefined) return
      event.preventDefault()
      if (onpick) pick(Number(at))
      else chanting.playFrom(line, Number(at))
    }
    const onkeydown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') open(event)
    }
    element.addEventListener('click', open)
    element.addEventListener('keydown', onkeydown)
    return () => {
      element.removeEventListener('click', open)
      element.removeEventListener('keydown', onkeydown)
    }
  }
</script>

<!-- On a phone each quarter starts a new row, where the reader can breathe. Rows that
  wrap inside a quarter are indented, so the two cannot be confused. -->
<p
  {@attach (onpick || playable) && listen}
  {@attach heard && light}
  class={{ line: true, marked: settings.marks === 'on', pointing: point !== undefined }}
  data-script={settings.script}
  lang={scripts[settings.script].lang}
>
  {#each quarters as pieces, q (q)}
    <span class={{ quarter: true, joined: pieces.at(-1)?.runs.at(-1)?.gap }}
      >{@html rows[q]}{#if end && q === quarters.length - 1}<span class="danda" aria-hidden="true">&nbsp;{end}</span>{/if}</span
    >
  {/each}
</p>

<style>
  .line { max-width: none; overflow-wrap: break-word; margin: 0 0 0.35em; font-family: var(--script); font-size: calc(var(--line-size, 1.45rem) * var(--scale)); line-height: 1.75; }
  .line:not([data-script='roman']) { line-height: 1.95; }
  .quarter { display: inline-block; max-width: 100%; margin-right: 0.35em; padding-left: 1em; text-indent: -1em; }
  .line :global(.word) { padding: 0.15rem 0; border-radius: 0.3rem; cursor: pointer; }
  .line :global(.short) { display: inline-block; min-width: 1.6rem; padding: 0; text-indent: 0; text-align: center; }
  .line :global(.short:first-child) { text-align: start; }
  /* Neither the green-blue of the reading marks nor the bar that shows which line is playing. The thick edge below it is
     for people who do not see the colour. */
  .line :global(.heard) { background: var(--heard); box-shadow: 0 0 0 0.12em var(--heard), 0 0.25em 0 0.06em var(--accent); }
  @media (hover: hover) {
    .line :global(.word:not(.heard):hover) { background: var(--accent-wash); }
  }
  @media (min-width: 60rem) {
    .line { font-size: calc(var(--line-size, 1.45rem) * 1.12 * var(--scale)); }
  }
  /* The first half of a word that runs on into the next quarter. The margin takes back the space between them. */
  .joined { margin-right: -0.25em; }
  @media (max-width: 40rem) {
    .quarter { display: block; margin-right: 0; }
  }
  .line :global(.break) { color: var(--mark); font-weight: 700; padding: 0 0.06em; }
  .pointing { color: var(--muted); }
  .pointing :global(strong) { color: var(--ink); }
  .danda { color: var(--muted); font-family: var(--deva); }
  .marked :global(.long) { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-decoration-thickness: 0.05em; text-underline-offset: 0.22em; text-decoration-skip-ink: none; }
  .marked:not([data-script='roman']) :global(.long) { text-underline-offset: 0.42em; }
  .marked :global(.changed) { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  @media (forced-colors: active) {
    .marked :global(.changed) { outline: 1px solid; }
    .line :global(.heard) { outline: 2px solid Highlight; }
  }
</style>
