<script lang="ts">
  import { t } from '../lib/labels'
  import { scripts } from '../lib/scripts'
  import { settings, show } from '../lib/settings.svelte'
  import Meaning from '../meanings/Meaning.svelte'
  import TranslationNote from '../meanings/TranslationNote.svelte'
  import { progress } from '../progress/progress.svelte'
  import { nameOfDay } from './name'

  const name = $derived(nameOfDay(progress.today))
  const address = $derived(name.n ? name.key : name.key.split('/')[0])
</script>

<section class="card" aria-labelledby="name-of-day">
  <h2 id="name-of-day">Name of the day</h2>
  <p class="sanskrit" lang={scripts[settings.script].lang}>{show(name.roman)}</p>
  <p class="meaning"><Meaning source={name.source} english={name.meaning} /></p>
  <TranslationNote of={[[name.source, name.meaning]]} />
  {#if name.text.id === 'vsn' && name.meaningSource !== 'editorial'}
    <p class="source">{name.meaningSource === 'editorial-from-sastry' ? 'Meaning based on Sastry’s commentary' : 'Meaning by R. A. Sastry, 1927'}</p>
  {/if}
  <p class="links">
    <a class="go" href="#/read/{address}">{name.n ? t`Name ${name.n} of the ${name.text.title}, verse ${name.verse}` : t`${name.text.title}, verse ${name.verse}`}</a>
    <a class="go" href="#/japa/{name.key}">Repeat it 108 times</a>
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
