<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'
  import { progress } from '../progress/progress.svelte'
  import { nameOfDay } from './name'

  const today = $derived(nameOfDay(progress.today))
  const name = $derived(today.name)
</script>

<section class="card" aria-labelledby="name-of-day" data-script={settings.script}>
  <h2 id="name-of-day">Name of the day</h2>
  <p class="sanskrit" lang={settings.script === 'roman' ? 'sa-Latn' : 'sa'}>{show(name.roman)}</p>
  <p class="meaning">{name.meaning}</p>
  <p class="source">
    {#if !name.meaningSource?.startsWith('editorial')}
      Meaning by R. A. Sastry, 1927
    {:else}
      {name.meaningSource === 'editorial' ? 'Meaning written by Claude' : 'Meaning written by Claude from Sastry’s commentary'}
      <span class="unreviewed">Unreviewed</span>
    {/if}
  </p>
  <p class="links">
    <a href="#/read/{today.key}">Name {name.n}, in verse {name.verse}</a>
    <a href="#/japa/{today.key}">Repeat it 108 times</a>
  </p>
</section>

<style>
  h2 { margin: 0; font: 600 0.9rem/1.55 var(--ui); color: var(--muted); }
  p { margin: 0.2rem 0; }
  .sanskrit { font: calc(1.8rem * var(--scale)) / 1.4 var(--script, var(--verse)); overflow-wrap: anywhere; }
  [data-script='devanagari'] .sanskrit { font-family: var(--deva); }
  .meaning { font-size: 1.1rem; }
  .source { color: var(--muted); font-size: 0.9rem; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  .links a { line-height: 2.75rem; }
</style>
