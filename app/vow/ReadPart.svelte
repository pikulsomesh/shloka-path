<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { keepScreenOn } from '../ekadashi/wake-lock'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import { dandaAfter } from '../lib/metre'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { settings } from '../lib/settings.svelte'
  import { verseTitle } from '../lib/text'
  import { progress } from '../progress/progress.svelte'
  import SanskritLine from '../reader/SanskritLine.svelte'
  import SecondLine from '../reader/SecondLine.svelte'
  import { keeping, step } from './keeping.svelte'

  // Kept as it was when the page opened, so that another tab or device cannot change the verses while they are read.
  const { vow, text, verses, heading } = untrack(() => ({
    vow: keeping.vow!,
    text: keeping.text!,
    verses: keeping.standing!.next!,
    heading: step(keeping.vow!.way, keeping.standing!.done + 1, keeping.standing!.total),
  }))
  const view = $derived(settings.view === 'printed' ? 'printed' : 'easy')
  const sections = text.sections
    .map((section) => ({ section, verses: section.verses.filter((verse) => verses.includes(verse)) }))
    .filter((each) => each.verses.length > 0)
  const unreviewed = verses.some(({ review }) => review.breaks === 'unreviewed')

  let busy = $state(false)
  let failed = $state(false)

  async function finish() {
    busy = true
    failed = false
    try {
      await progress.record(vow.way === 'parts' ? { kind: 'part', vow: vow.id, to: verses.at(-1)!.id } : { kind: 'reading', text: text.id })
      location.hash = '#/vow'
    } catch {
      failed = true
      busy = false
    }
  }

  onMount(() => keepScreenOn(() => {}))
</script>

<div class="page">
  <div class="bar"><a href="#/vow">Close</a><span>{heading}</span><span class="tools"><ScriptButton /><DisplayButton /></span></div>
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
  <p class="end"><button type="button" class="progress-button main" disabled={busy} onclick={finish}>I have read this</button></p>
  {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
</div>

<style>
  .page { max-width: 44rem; margin: 0 auto; --line-size: 1.5rem; }
  .bar { position: sticky; top: 0; z-index: 1; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 1rem; margin-bottom: 1rem; padding-top: env(safe-area-inset-top); background: var(--paper); border-bottom: 1px solid var(--line); text-align: center; color: var(--muted); }
  .bar a { min-width: 2.75rem; line-height: 2.75rem; }
  .tools { display: flex; }
  h2 { margin: 2.5rem 0 0.5rem; }
  article { padding: 0.75rem 0; }
  .number { margin: 0; font-size: 0.85rem; }
  .quiet, .number { color: var(--muted); }
  .end { margin: 2.5rem 0 1rem; }
</style>
