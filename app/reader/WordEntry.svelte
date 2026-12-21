<script lang="ts">
  import type { Word } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import { commentaryOn, nameOf } from '../lib/text'

  let { word }: { word: Word } = $props()
  const name = $derived(nameOf(word))

  const sure = {
    high: 'The sources agree on this split.',
    medium: 'This split is likely, but not certain.',
    low: 'This split is uncertain. The sources give more than one.',
  }
</script>

<section data-script={settings.script}>
  <h2 class="sanskrit">{show(word.form)}</h2>
  {#if name}
    <p class="number">Name {name.n}</p>
    <p class="meaning">{name.meaning}</p>
    {#if name.other}
      <p>Another reading here is <span class="sanskrit">{show(name.other.roman)}</span>: {name.other.meaning}</p>
    {/if}
  {:else if word.meaning}
    <p class="meaning">{word.meaning}</p>
  {/if}
  {#if word.parts.length > 1}
    <p class="sanskrit parts">{word.parts.map(show).join(' + ')}</p>
  {/if}
  {#if word.inside || word.join}
    <ul>
      {#each word.inside ?? [] as change (change)}<li>Inside the word: {change}</li>{/each}
      {#if word.join}<li>With the word before it: {word.join}</li>{/if}
    </ul>
  {/if}
  {#if word.note}<p>{word.note}</p>{/if}
  {#if word.confidence !== 'high' || word.alternatives}
    <p class="doubt">{word.confidence === 'high' ? 'The commentary also gives another reading.' : sure[word.confidence]}</p>
  {/if}
  {#if word.alternatives}
    <p>Also explained as:</p>
    <ul>
      {#each word.alternatives as other (other)}<li>{other}</li>{/each}
    </ul>
  {/if}
  {#await name && commentaryOn(name) then about}
    {#if about?.commentary}
      <details>
        <summary>Śaṅkara’s commentary</summary>
        <p>{about.commentary}</p>
        <p class="source">Translated by R. A. Sastry, 1927. The text comes from a machine scan and has not been checked against the book, so expect stray marks.</p>
      </details>
    {/if}
    {#if about?.vyakhya}
      <details>
        <summary>Notes from another commentary</summary>
        <p>{about.vyakhya}</p>
        <p class="source">From the Vyākhyā that Sastry prints after Śaṅkara. He says that it quotes mostly from Parāśara Bhaṭṭar.</p>
      </details>
    {/if}
  {:catch}
    <p>The commentary could not be loaded. Check your connection, then open the name again.</p>
  {/await}
</section>

<style>
  section:global(:not(:first-child)) { margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
  h2 { margin: 0; font-size: 1.6rem; }
  .sanskrit { font-family: var(--verse); }
  [data-script='devanagari'] .sanskrit { font-family: var(--deva); font-weight: 400; }
  p { margin: 0.35rem 0; }
  .number, .source { color: var(--muted); font-size: 0.9rem; }
  .meaning { font-size: 1.1rem; }
  .parts { font-size: 1.25rem; }
  .doubt { color: var(--mark); }
  ul { margin: 0.35rem 0; padding-left: 1.2rem; }
  summary { cursor: pointer; line-height: 2.75rem; color: var(--mark); }
</style>
