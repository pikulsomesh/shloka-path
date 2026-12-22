<script lang="ts">
  import type { Line, Word } from '../../content/types'
  import { chanting } from '../lib/chanting.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { drawTones, hasTones } from '../lib/tones'
  import { firstSyllable, markLine, runsToHtml, soundsBefore, type Piece } from './marks'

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
    /** Leaves these printed words blank, or shows just their first syllable. */
    hidden?: ReadonlyMap<number, 'word' | 'start'>
    /** Called with the printed word whose blank was tapped. */
    onreveal?: (at: number) => void
  }
  let { line, view, metre, end, onpick, only, point, hidden, onreveal }: Props = $props()

  const quarters = $derived.by(() => {
    const all = markLine(line, view, metre, settings.script)
    if (only === undefined) return all
    return all.map((pieces) => pieces.filter((piece) => piece.at === only)).filter((pieces) => pieces.length > 0)
  })
  const whole = $derived(only === undefined && point === undefined)
  /** While its verse is in the player, a tap on a word plays from there, unless the page has its own use for a tap. */
  const playable = $derived(whole && !onpick && chanting.lines.includes(line))
  const heard = $derived(whole && chanting.line === line)
  const isHeard = (at: number) => heard && (chanting.word === undefined || chanting.word === at)
  const pick = (at: number) => onpick?.(line.words.filter((word) => word.at.includes(at)))

  /** The first syllable of a hidden word, or nothing where a quarter starts inside the word. */
  const hint = (piece: Piece, q: number, p: number) =>
    hidden?.get(piece.at) === 'start' && !soundsBefore(quarters, q, p, 0) ? show(firstSyllable(piece)) : ''
  /** About as wide as the word, so that its length is a hint too. */
  const width = (piece: Piece) => `${piece.runs.reduce((length, run) => length + run.roman.length, 0) * 0.5}em`

  /** The line below a low tone and the line below a long vowel look alike, so a line shows one kind or the other. */
  const toned = $derived(settings.tones === 'on' && hasTones(line.printed))

  const html = (q: number, p: number) => (toned ? drawTones(runsToHtml(quarters, q, p, show)) : runsToHtml(quarters, q, p, show))

  /** A word that can be a single letter or two in an Indian script, which would be too narrow to tap. */
  const isShort = (piece: Piece) => piece.runs.reduce((length, run) => length + run.roman.length, 0) <= 5

  // The words are spans because a real button cannot wrap onto a second row like text.
  function word(piece: Piece, q: number, p: number): string {
    if (onpick) return `<span class="word${isShort(piece) ? ' short' : ''}" role="button" tabindex="0" data-at="${piece.at}">${html(q, p)}</span>`
    return piece.at === point ? `<strong>${html(q, p)}</strong>` : html(q, p)
  }

  /** Whether the closing mark comes after this word. */
  const closes = (q: number, p: number) => !!end && q === quarters.length - 1 && p === quarters[q]!.length - 1
  const danda = $derived(`<span class="danda" aria-hidden="true">&nbsp;${end}</span>`)
  /** A word drawn as a box. A browser may start a new row after one, even before a space that never breaks. */
  const isBox = (piece: Piece) => !!hidden?.has(piece.at) || (!!(onpick || playable) && isShort(piece))
  const closed = (html: string, piece: Piece, q: number, p: number) =>
    !closes(q, p) ? html : isBox(piece) ? `<span class="closing">${html}${danda}</span>` : html + danda

  /** Words that light up or hide are drawn one by one, so that the keyboard keeps its place when one of them changes. */
  const changes = $derived(playable || heard || !!hidden?.size)

  function tap(at: number) {
    if (hidden?.has(at)) onreveal?.(at)
    else if (onpick) pick(at)
    else if (playable) chanting.playFrom(line, at)
  }

  /** One pair of listeners serves every word of the line. */
  function listen(element: HTMLElement) {
    const open = (event: Event) => {
      const at = (event.target as Element).closest<HTMLElement>('[data-at]')?.dataset.at
      if (at === undefined) return
      event.preventDefault()
      tap(Number(at))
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

{#snippet single(piece: Piece, q: number, p: number)}
  {#if hidden?.has(piece.at)}{const start = $derived(hint(piece, q, p))}<button
      type="button"
      class="blank"
      style:width={width(piece)}
      data-at={piece.at}
      aria-label={`Hidden word ${piece.at + 1}${start && `, starts with ${start}`}, show it`}>{start}</button
    >{:else if onpick || playable}<span
      class={{ word: true, short: isShort(piece), heard: isHeard(piece.at) }}
      role="button"
      tabindex="0"
      data-at={piece.at}
      title={onpick ? undefined : 'Play from here'}>{@html html(q, p)}</span
    >{:else}{@html word(piece, q, p)}{/if}
{/snippet}

<!-- On a phone each quarter starts a new row, where the reader can breathe. Rows that
  wrap inside a quarter are indented, so the two cannot be confused. -->
<p
  {@attach (onpick || changes) && listen}
  class={{ line: true, marked: settings.marks === 'on', toned, pointing: point !== undefined }}
  data-script={settings.script}
  lang={scripts[settings.script].lang}
>
  {#each quarters as pieces, q (q)}
    <span class={{ quarter: true, joined: pieces.at(-1)?.runs.at(-1)?.gap }}
      >{#if changes}{#each pieces as piece, p (p)}{p > 0 ? ' ' : ''}{#if closes(q, p)}<span class={{ closing: isBox(piece) }}
              >{@render single(piece, q, p)}{@html danda}</span
            >{:else}{@render single(piece, q, p)}{/if}{/each}{:else}{@html pieces.map((piece, p) => closed(word(piece, q, p), piece, q, p)).join(' ')}{/if}</span
    >
  {/each}
</p>

<style>
  .line { max-width: none; overflow-wrap: break-word; margin: 0 0 0.35em; font-family: var(--script); font-size: calc(var(--line-size, 1.45rem) * var(--scale)); line-height: 1.75; }
  .line:not([data-script='roman']) { line-height: 1.95; }
  .quarter { display: var(--quarter, inline-block); max-width: 100%; margin-right: 0.35em; padding-left: 1em; text-indent: -1em; }
  .line :global(.word) { padding: 0.15rem 0; border-radius: 0.3rem; cursor: pointer; }
  /* Neither the green-blue of the reading marks nor the bar that shows which line is playing. The thick edge below it is
     for people who do not see the colour. */
  .heard { background: var(--heard); box-shadow: 0 0 0 0.12em var(--heard), 0 0.25em 0 0.06em var(--accent); }
  .line :global(.short) { display: inline-block; min-width: 1.6rem; padding: 0; text-indent: 0; text-align: center; }
  .line :global(:is(.quarter, .closing:first-child) > .short:first-child) { text-align: start; }
  .blank { max-width: 100%; min-width: 1.75rem; height: 1.6em; padding: 0 0.2em; border: 0; border-bottom: 2px solid var(--muted); border-radius: 0; background: none; color: inherit; font: inherit; line-height: 1.6; text-align: start; text-indent: 0; white-space: nowrap; vertical-align: baseline; cursor: pointer; }
  /* Room for the closing mark beside it. */
  .closing .blank { max-width: calc(100% - 1.5em); }
  /* An empty button would sit on its lower edge, below the words beside it. */
  .blank::after { content: '\200b'; }
  @media (hover: hover) {
    .line :global(.word:not(.heard):hover), .blank:hover { background: var(--accent-wash); }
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
  .line :global(.closing) { white-space: nowrap; }
  .line :global(.danda) { color: var(--muted); font-family: var(--deva); }
  .marked:not(.toned) :global(.long) { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-decoration-thickness: 0.05em; text-underline-offset: 0.22em; text-decoration-skip-ink: none; }
  .marked:not([data-script='roman'], .toned) :global(.long) { text-underline-offset: 0.42em; }
  /* The Roman letters of the app's font have no tone marks, so they are drawn. */
  .line :global(.low) { text-decoration: underline; text-decoration-thickness: 0.07em; text-underline-offset: 0.2em; text-decoration-skip-ink: none; }
  .line :global(:is(.high, .high-long)) { position: relative; }
  .line :global(:is(.high, .high-long)::after) { content: ''; position: absolute; left: calc(50% - 0.035em); top: 0.02em; width: 0; height: 0.3em; border-left: 0.07em solid; }
  .line :global(.high-long::after) { left: calc(50% - 0.12em); width: 0.12em; border-right: 0.07em solid; }
  .marked :global(.changed) { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  @media (forced-colors: active) {
    .marked :global(.changed) { outline: 1px solid; }
    .heard { outline: 2px solid Highlight; }
  }
</style>
