<script lang="ts">
  import type { Verse } from '../../content/types'
  import { meaningOfVerse } from '../lib/meanings'
  import { findVerse } from '../lib/text'
  import MeaningLabel from '../review/MeaningLabel.svelte'
  import Meaning from './Meaning.svelte'
  import { verseSource } from './sources'

  let { verse }: { verse: Verse } = $props()
  let open = $state(false)
</script>

<details bind:open>
  <summary>{verse.meaning ? 'Explanation' : 'Meaning and explanation'}</summary>
  {#if open}
    {#await meaningOfVerse(verse)}
      <p>Loading…</p>
    {:then more}
      {#if more?.meaning}<p class="meaning"><Meaning source={verseSource(verse)} english={more.meaning} /></p>{/if}
      {#if more?.explanation}<p><Meaning source={verseSource(verse, 'explanation')} english={more.explanation} /></p>{/if}
      {#if more?.uncertain}<p class="doubt"><Meaning source={verseSource(verse, 'uncertain')} english={more.uncertain} /></p>{/if}
      {#if more}
        <p class="source"><MeaningLabel id="sense/{findVerse(verse.id)?.text.id}/{verse.id}" meaning={more} {verse} /></p>
      {:else}
        <p>This verse has no explanation yet.</p>
      {/if}
    {:catch}
      <p>The explanation could not be loaded. Check your connection, then close this and open it again.</p>
    {/await}
  {/if}
</details>

<style>
  summary { cursor: pointer; line-height: 2.75rem; color: var(--accent); }
  p { margin: 0.35rem 0; }
  .meaning { font-size: 1.1rem; }
  .doubt { color: var(--accent); }
  .source { color: var(--muted); font-size: 0.9rem; }
</style>
