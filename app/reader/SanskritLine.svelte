<script lang="ts">
  import type { Line, Word } from '../../content/types'
  import { chanting } from '../lib/chanting.svelte'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { firstSyllable, markLine, soundsBefore, type Piece } from './marks'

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

  /** A word of a letter or two, which would be too narrow to tap. */
  const isShort = (piece: Piece) => piece.runs.reduce((length, run) => length + run.roman.length, 0) <= 3

  // The words are spans because a real button cannot wrap onto a second row like text.
  function onkeydown(event: KeyboardEvent, at: number) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    tap(at)
  }
  const tap = (at: number) => (onpick ? pick(at) : chanting.playFrom(line, at))
</script>

{#snippet runs(piece: Piece, q: number, p: number)}
  {#each piece.runs as run, i (i)}{#if run.gap}<span class="break">-</span><wbr />{:else if run.long || run.changed}<span
        class={{ long: run.long, changed: run.changed }}>{show(run.roman, soundsBefore(quarters, q, p, i))}</span
      >{:else}{show(run.roman, soundsBefore(quarters, q, p, i))}{/if}{/each}
{/snippet}

<!-- On a phone each quarter starts a new row, where the reader can breathe. Rows that
  wrap inside a quarter are indented, so the two cannot be confused. -->
<p class={{ line: true, marked: settings.marks === 'on', pointing: point !== undefined }} data-script={settings.script} lang={scripts[settings.script].lang}>
  {#each quarters as pieces, q (q)}
    <span class={{ quarter: true, joined: pieces.at(-1)?.runs.at(-1)?.gap }}
      >{#each pieces as piece, i (i)}{i > 0 ? ' ' : ''}{#if hidden?.has(piece.at)}{const start = $derived(hint(piece, q, i))}<button
            type="button"
            class="blank"
            style:width={width(piece)}
            aria-label={`Hidden word ${piece.at + 1}${start && `, starts with ${start}`}, show it`}
            onclick={() => onreveal?.(piece.at)}>{start}</button
          >{:else if onpick || playable}<span
            class={{ word: true, short: isShort(piece), heard: isHeard(piece.at) }}
            role="button"
            tabindex="0"
            title={onpick ? undefined : 'Play from here'}
            onclick={() => tap(piece.at)}
            onkeydown={(event) => onkeydown(event, piece.at)}>{@render runs(piece, q, i)}</span
          >{:else if piece.at === point}<strong>{@render runs(piece, q, i)}</strong>{:else}{@render runs(piece, q, i)}{/if}{/each}{#if end && q === quarters.length - 1}<span class="danda" aria-hidden="true">&nbsp;{end}</span>{/if}</span
    >
  {/each}
</p>

<style>
  .line { max-width: none; overflow-wrap: break-word; margin: 0 0 0.35em; font-family: var(--script); font-size: calc(var(--line-size, 1.45rem) * var(--scale)); line-height: 1.75; }
  .line:not([data-script='roman']) { line-height: 1.95; }
  .quarter { display: inline-block; max-width: 100%; margin-right: 0.35em; padding-left: 1em; text-indent: -1em; }
  .word { padding: 0.15rem 0; border-radius: 0.3rem; cursor: pointer; }
  /* Neither the green-blue of the reading marks nor the bar that shows which line is playing. The thick edge below it is
     for people who do not see the colour. */
  .heard { background: var(--heard); box-shadow: 0 0 0 0.12em var(--heard), 0 0.25em 0 0.06em var(--accent); }
  .short { display: inline-block; min-width: 1.6rem; padding: 0; text-indent: 0; text-align: center; }
  .short:first-child { text-align: start; }
  .blank { max-width: 100%; min-width: 1.75rem; height: 1.6em; padding: 0 0.2em; border: 0; border-bottom: 2px dashed var(--muted); border-radius: 0; background: none; color: inherit; font: inherit; line-height: 1.6; text-align: start; text-indent: 0; white-space: nowrap; vertical-align: baseline; cursor: pointer; }
  /* An empty button would sit on its lower edge, below the words beside it. */
  .blank::after { content: '\200b'; }
  @media (hover: hover) {
    .word:not(.heard):hover, .blank:hover { background: var(--accent-wash); }
  }
  @media (min-width: 60rem) {
    .line { font-size: calc(var(--line-size, 1.45rem) * 1.12 * var(--scale)); }
  }
  /* The first half of a word that runs on into the next quarter. The margin takes back the space between them. */
  .joined { margin-right: -0.25em; }
  @media (max-width: 40rem) {
    .quarter { display: block; margin-right: 0; }
  }
  .break { color: var(--mark); font-weight: 700; padding: 0 0.06em; }
  .pointing { color: var(--muted); }
  .pointing strong { color: var(--ink); }
  .danda { color: var(--muted); font-family: var(--deva); }
  .marked .long { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-decoration-thickness: 0.05em; text-underline-offset: 0.22em; text-decoration-skip-ink: none; }
  .marked:not([data-script='roman']) .long { text-underline-offset: 0.42em; }
  .marked .changed { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  @media (forced-colors: active) {
    .marked .changed { outline: 1px solid; }
    .heard { outline: 2px solid Highlight; }
  }
</style>
