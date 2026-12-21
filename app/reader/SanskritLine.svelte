<script lang="ts">
  import type { Line, Word } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import { markLine } from './marks'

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

  // The words are spans because a real button cannot wrap onto a second row like text.
  function onkeydown(event: KeyboardEvent, at: number) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    pick(at)
  }
</script>

{#snippet runs(piece: (typeof quarters)[number][number])}
  {#each piece.runs as run, i (i)}{#if run.gap}<span class="break">-</span><wbr />{:else if run.long || run.changed}<span
        class={{ long: run.long, changed: run.changed }}>{show(run.roman)}</span
      >{:else}{show(run.roman)}{/if}{/each}
{/snippet}

<!-- On a phone each quarter starts a new row, where the reader can breathe. Rows that
  wrap inside a quarter are indented, so the two cannot be confused. -->
<p class={{ line: true, marked: settings.marks === 'on' }} data-script={settings.script} lang={settings.script === 'devanagari' ? 'sa' : 'sa-Latn'}>
  {#each quarters as pieces, q (q)}
    <span class="quarter"
      >{#each pieces as piece, i (i)}{i > 0 ? ' ' : ''}{#if onpick}<span
            class="word"
            role="button"
            tabindex="0"
            onclick={() => pick(piece.at)}
            onkeydown={(event) => onkeydown(event, piece.at)}>{@render runs(piece)}</span
          >{:else}{@render runs(piece)}{/if}{/each}{#if end && q === quarters.length - 1}<span class="danda" aria-hidden="true">&nbsp;{end}</span>{/if}</span
    >
  {/each}
</p>

<style>
  .line { max-width: none; margin: 0 0 0.35em; font-family: var(--verse); font-size: calc(var(--line-size, 1.45rem) * var(--scale)); line-height: 1.75; }
  .line[data-script='devanagari'] { font-family: var(--deva); line-height: 1.95; }
  .quarter { display: inline-block; max-width: 100%; margin-right: 0.35em; padding-left: 1em; text-indent: -1em; }
  .word { padding: 0.15rem 0; border-radius: 0.3rem; cursor: pointer; }
  @media (hover: hover) {
    .word:hover { background: var(--mark-wash); }
  }
  @media (max-width: 40rem) {
    .quarter { display: block; margin-right: 0; }
  }
  .break { color: var(--mark); font-weight: 700; padding: 0 0.06em; }
  .danda { color: var(--muted); font-family: var(--deva); }
  .marked .long { text-decoration: underline; text-decoration-color: var(--muted); text-decoration-thickness: 0.07em; text-underline-offset: 0.22em; text-decoration-skip-ink: none; }
  .marked[data-script='devanagari'] .long { text-underline-offset: 0.42em; }
  .marked .changed { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  @media (forced-colors: active) {
    .marked .changed { outline: 1px solid; }
  }
</style>
