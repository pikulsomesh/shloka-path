<script lang="ts">
  import type { Word } from '../../content/types'
  import { namePanels } from '../lib/plugins'
  import { settings, show } from '../lib/settings.svelte'
  import { meaningOfName } from '../lib/meanings'
  import { commentaryOn, nameOf, pageOfName, textIdOf } from '../lib/text'
  import { languages } from '../meanings/languages'
  import Meaning from '../meanings/Meaning.svelte'
  import { nameSource, otherSource, sourceOf } from '../meanings/sources'
  import { translate } from '../meanings/translations.svelte'
  import WordMeaning from '../meanings/WordMeaning.svelte'
  import MeaningLabel from '../review/MeaningLabel.svelte'
  import Commentary from './Commentary.svelte'
  import { t } from '../lib/labels'

  /** On a name's own page the heading stands above, and the link to that page is not needed. */
  let { word, page = false }: { word: Word; page?: boolean } = $props()
  const name = $derived(nameOf(word))
  const english = $derived(name?.meaning ?? word.meaning ?? '')
  const translated = $derived(translate(sourceOf(word), english))

  // labels
  const sure = {
    high: 'The sources agree on this split.',
    medium: 'This split is likely, but not certain.',
    low: 'This split is uncertain.',
  }
</script>

<section data-script={settings.script}>
  {#if !page}<h2 class="sanskrit">{show(word.form)}</h2>{/if}
  {#if name}
    {#if !page}<p class="number">Name {name.n}</p>{/if}
    <p class="meaning"><WordMeaning {word} /></p>
    {#if name.other}
      <p>Another reading here is <span class="sanskrit">{show(name.other.roman)}</span>: <Meaning source={otherSource(name)} english={name.other.meaning} /></p>
    {/if}
    {#await settings.depth !== 'short' && meaningOfName(name) then more}
      {#if more && more.explanation}<p><Meaning source={nameSource(name, 'explanation')} english={more.explanation} /></p>{/if}
      {#if more && more.uncertain}<p class="doubt"><Meaning source={nameSource(name, 'uncertain')} english={more.uncertain} /></p>{/if}
      {#if more && more.explanation}<p class="source"><MeaningLabel id="sense/{textIdOf(name)}/{name.n}" meaning={more} /></p>{/if}
    {:catch}
      <p>The explanation could not be loaded. Check your connection, then open the name again.</p>
    {/await}
    {#if !page}<p><a class="open" href={pageOfName(name)}>Open this name</a></p>{/if}
  {:else if word.meaning}
    <p class="meaning"><WordMeaning {word} /></p>
  {/if}
  {#if translated}
    <p class="english">In English: <span lang="en">{english}</span>. The {t(languages[settings.meanings].name)} is an <a href="#/help/unreviewed">unreviewed translation</a>.</p>
  {/if}
  {#if word.parts.length > 1}
    <p class="sanskrit parts">{word.parts.map((part) => show(part)).join(' + ')}</p>
  {/if}
  {#if word.inside || word.join}
    <ul>
      {#each new Set(word.inside) as change (change)}<li>Inside the word: <span lang="en">{change}</span></li>{/each}
      {#if word.join}<li>With the word before it: <span lang="en">{word.join}</span></li>{/if}
    </ul>
  {/if}
  {#if word.note}<p lang="en">{word.note}</p>{/if}
  {#if word.confidence !== 'high' || word.alternatives}
    <p class="doubt">{word.confidence === 'high' ? 'The commentary also gives another reading.' : t(sure[word.confidence])}</p>
  {/if}
  {#if word.alternatives}
    <p>Also explained as:</p>
    <ul>
      {#each word.alternatives as other (other)}<li lang="en">{other}</li>{/each}
    </ul>
  {/if}
  {#await name && commentaryOn(name) then about}
    {#if about?.commentary}
      <Commentary title="Śaṅkara’s commentary" source="Translated by R. A. Sastry, 1927." text={about.commentary} />
    {/if}
    {#if about?.vyakhya}
      <details>
        <summary>Notes from another commentary</summary>
        <p lang="en">{about.vyakhya}</p>
        <p class="source">From the Vyākhyā that Sastry prints after Śaṅkara. He says that it quotes mostly from Parāśara Bhaṭṭar.</p>
      </details>
    {/if}
  {:catch}
    <p>The commentary could not be loaded. Check your connection, then open the name again.</p>
  {/await}
  {#if name}{#each namePanels as { component: Panel }, i (i)}<Panel {name} />{/each}{/if}
</section>

<style>
  section:global(:not(:first-child)) { margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
  h2 { margin: 0; font-size: 1.6rem; }
  .sanskrit { font-family: var(--script); }
  section:not([data-script='roman']) .sanskrit { font-weight: 400; }
  p { margin: 0.35rem 0; }
  .number, .source, .english { color: var(--muted); font-size: 0.9rem; }
  .open { display: inline-block; line-height: 2.75rem; }
  .meaning { font-size: 1.1rem; }
  .parts { font-size: 1.25rem; }
  .doubt { color: var(--accent); }
  ul { margin: 0.35rem 0; padding-left: 1.2rem; }
</style>
