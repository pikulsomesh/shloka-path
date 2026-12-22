<script lang="ts">
  import type { Verse } from '../../content/types'
  import { meaningOfVerse } from '../lib/meanings'
  import { findVerse } from '../lib/text'
  import { settings } from '../lib/settings.svelte'
  import DepthChoice from './DepthChoice.svelte'
  import Meaning from './Meaning.svelte'
  import { simpleMeaningOf } from './simple'

  let { verse }: { verse: Verse } = $props()
  let open = $state(false)
  const source = (field: 'meaning' | 'explanation' | 'uncertain') =>
    ({ kind: 'verses', text: findVerse(verse.id)?.text.id ?? '', key: verse.id, field }) as const
</script>

<details bind:open>
  <summary>{verse.meaning ? 'Explanation' : 'Meaning and explanation'}</summary>
  {#if open}
    <DepthChoice />
    {#await Promise.all([meaningOfVerse(verse), simpleMeaningOf(verse)])}
      <p>Loading…</p>
    {:then [more, simple]}
      {#if settings.depth === 'simple' && simple}
        <p class="meaning" lang="en">{simple}</p>
      {:else}
        {#if settings.depth === 'simple'}<p class="source">This verse has no simple version yet.</p>{/if}
        {#if more?.meaning}<p class="meaning"><Meaning source={source('meaning')} english={more.meaning} /></p>{/if}
        {#if settings.depth !== 'short'}
          {#if more?.explanation}<p><Meaning source={source('explanation')} english={more.explanation} /></p>{/if}
          {#if more?.uncertain}<p class="doubt"><Meaning source={source('uncertain')} english={more.uncertain} /></p>{/if}
        {:else if verse.meaning}
          <p>The short meaning is above. Choose “Full” to read the explanation.</p>
        {/if}
      {/if}
      {#if more || simple}
        <p class="source">Written by Claude. <a href="#/help/unreviewed">Unreviewed</a>.</p>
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
