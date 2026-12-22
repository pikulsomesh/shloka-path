<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import type { Verse } from '../../content/types'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { dandaAfter } from '../lib/metre'
  import LanguageButton from '../lib/LanguageButton.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { verseTitle, type Text } from '../lib/text'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import SecondLine from '../reader/SecondLine.svelte'

  /** Some verses of a text to read aloud, on a page without the menu. The verses must not change while they are read. */
  let { text, verses, heading, close, children }: {
    text: Text
    verses: readonly Verse[]
    /** Stands at the top while reading. */
    heading: string
    /** Where Close leads. */
    close: string
    /** What stands after the last verse. */
    children: Snippet
  } = $props()

  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')
  const sections = $derived(
    text.sections
      .map((section) => ({ section, verses: section.verses.filter((verse) => verses.includes(verse)) }))
      .filter((each) => each.verses.length > 0),
  )
  const unreviewed = $derived(verses.some(({ review }) => review.breaks === 'unreviewed'))

  onMount(() => keepScreenOn(() => {}))
</script>

<div class="page">
  <div class="bar"><a class="chip" href={close}>Close</a><span>{heading}</span><span class="tools"><LanguageButton /><ScriptButton /><DisplayButton /></span></div>
  <h1>{text.title}</h1>
  {#if unreviewed}<p class="quiet"><a class="unreviewed" href="#/help/unreviewed">Unreviewed</a> The word breaks are not checked by a person yet.</p>{/if}
  {#each sections as { section, verses: these } (section.id)}
    {#if text.sections.length > 1}<h2>{section.title}</h2>{/if}
    {#each these as verse (verse.id)}
      <article aria-label={verseTitle(verse, section)}>
        {#if verse.number}<p class="number">{verse.number}</p>{/if}
        {#if verse.speaker}<div class="quiet"><SanskritLine line={verse.speaker} {view} metre="prose" /></div>{/if}
        {#each verse.lines as line, i (i)}
          <SanskritLine {line} {view} metre={verse.metre} end={dandaAfter(verse, i)} />
          <SecondLine {line} {view} />
        {/each}
      </article>
    {/each}
  {/each}
  <div class="end">{@render children()}</div>
</div>

<style>
  .page { max-width: 44rem; margin: 0 auto; --line-size: 1.5rem; }
  .bar { position: sticky; top: 0; z-index: 1; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 1rem; margin-bottom: 1rem; padding-top: env(safe-area-inset-top); background: var(--paper); border-bottom: 1px solid var(--line); text-align: center; color: var(--muted); }
  .bar a { padding: 0 0.8rem; }
  .tools { display: flex; }
  h2 { margin: 2.5rem 0 0.5rem; }
  article { padding: 0.75rem 0; }
  .number { margin: 0; font-size: 0.85rem; }
  .quiet, .number { color: var(--muted); }
  .end { margin: 2.5rem 0 1rem; }
</style>
