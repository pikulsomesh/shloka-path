<script lang="ts">
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import { texts } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource } from '../meanings/sources'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import { progress } from '../progress/progress.svelte'
  import { nameOfDay } from './name'

  const today = $derived(nameOfDay(progress.today))
  const name = $derived(today.name)
</script>

<section class="card" aria-labelledby="name-of-day">
  <h2 id="name-of-day">Name of the day</h2>
  <p class="sanskrit" lang={scripts[settings.script].lang}>{show(name.roman)}</p>
  <p class="meaning"><Meaning source={nameSource(name)} english={name.meaning} /></p>
  <TranslationNote of={[[nameSource(name), name.meaning]]} />
  <p class="source">
    {#if !name.meaningSource?.startsWith('editorial')}
      Meaning by R. A. Sastry, 1927
    {:else}
      {name.meaningSource === 'editorial' ? 'Meaning written by Claude' : 'Meaning written by Claude from Sastry’s commentary'}
      <span class="unreviewed">Unreviewed</span>
    {/if}
  </p>
  <p class="links">
    <a class="go" href="#/read/{today.key}">Name {name.n} of the {texts[0]?.title}, verse {name.verse}</a>
    <a class="go" href="#/japa/{today.key}">Repeat it 108 times</a>
  </p>
</section>

<style>
  h2 { margin: 0; font: 600 0.9rem/1.55 var(--ui); color: var(--muted); }
  p { margin: 0.2rem 0; }
  .sanskrit { font: calc(1.8rem * var(--scale)) / 1.4 var(--script); overflow-wrap: anywhere; }
  .meaning { font-size: 1.1rem; }
  .source { color: var(--muted); font-size: 0.9rem; }
  .links { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
</style>
