<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import Choice from '../lib/Choice.svelte'
  import DisplayButton from '../lib/DisplayButton.svelte'
  import ScriptButton from '../lib/ScriptButton.svelte'
  import { holdInView } from '../lib/scroll'
  import { settings, show } from '../lib/settings.svelte'
  import { texts, verseTitle } from '../lib/text'
  import VerseView from '../reader/VerseView.svelte'
  import WordDetails from '../reader/WordDetails.svelte'
  import { origins } from './origins'
  import { t } from '../lib/labels'

  /** A moment of the day to open at, such as "sleep". */
  let { rest }: { rest: string[] } = $props()

  const { sections } = texts.find(({ id }) => id === 'prayers')!
  const views = [
    { value: 'easy' as const, label: 'Easy to say' },
    { value: 'printed' as const, label: 'As printed' },
    { value: 'meaning' as const, label: 'By meaning' },
  ]

  let picked = $state.raw<{ verse: Verse; line: number; words: Word[] } | null>(null)

  $effect(() => {
    const moment = document.getElementById(`moment-${rest[0]}`)
    if (moment) void holdInView(moment)
  })

  const otherWordings = (verse: Verse) => verse.lines.flatMap(({ variants }) => variants ?? [])
</script>

<h1>Prayers for the day</h1>
<p>Say one at its moment. Each takes less than a minute.</p>
<nav aria-label="Moments of the day">
  <ul>
    {#each sections as { id, title } (id)}<li><a href="#/prayers/{id}">{title}</a></li>{/each}
  </ul>
</nav>

<div class="row">
  <Choice label="View" hideLabel options={views} bind:value={settings.view} />
  <span class="tools"><ScriptButton /><DisplayButton /></span>
</div>

{#each sections as section (section.id)}
  <section aria-labelledby="moment-{section.id}">
    <h2 id="moment-{section.id}">{section.title}</h2>
    {#each section.verses as verse (verse.id)}
      <VerseView {verse} title={verse.number ? `Prayer ${verse.number}` : verseTitle(verse, section)} onpick={(line, words) => (picked = { verse, line, words })} />
      <details>
        <summary>About prayer {verse.number}</summary>
        <p>{t(origins[verse.id]!)}</p>
        {#if otherWordings(verse).length > 0}
          <p>Some people say a line differently. If your family does, keep to theirs.</p>
          <ul>
            {#each otherWordings(verse) as { reading, note, source } (reading)}
              <li><span class="reading" lang="sa">{show(reading)}</span> <span lang="en">{note}</span> <span class="source">Seen in: {source}.</span></li>
            {/each}
          </ul>
        {/if}
      </details>
    {/each}
  </section>
{/each}

<p class="source">Claude chose these prayers and wrote the word breaks and meanings. No person has checked them yet.</p>

{#if picked}
  {#key picked}<WordDetails {...picked} onclose={() => (picked = null)} />{/key}
{/if}

<style>
  nav ul { display: flex; flex-wrap: wrap; gap: 0 1.25rem; margin: 0.5rem 0; padding: 0; list-style: none; }
  nav a { display: inline-block; line-height: 2.75rem; }
  /* The three choices and the buttons share one row, as on Read. */
  .row { display: flex; align-items: center; justify-content: space-between; }
  .row :global(.options span) { padding: 0 clamp(0.25rem, 1.2vw, 0.9rem); font-size: clamp(0.75rem, 3.3vw, 1rem); }
  .tools { display: flex; flex: none; }
  .tools :global(.script) { min-width: 2.25rem; }
  h2 { margin-bottom: 0.75rem; scroll-margin-top: 1rem; }
  details { max-width: 40rem; margin-bottom: 1rem; }
  summary { min-height: 2.75rem; padding: 0.6rem 0; color: var(--accent); cursor: pointer; }
  details ul { margin: 0.5rem 0; padding-left: 1.25rem; }
  li { margin-bottom: 0.5rem; }
  nav li { margin: 0; }
  .reading { display: block; font-family: var(--script); font-size: 1.15rem; }
  .source { color: var(--muted); }
</style>
