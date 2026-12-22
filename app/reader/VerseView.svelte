<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { dandaAfter } from '../lib/metre'
  import { versePanels } from '../lib/plugins'
  import { settings, show } from '../lib/settings.svelte'
  import { findVerse } from '../lib/text'
  import Meaning from '../meanings/Meaning.svelte'
  import WordMeaning from '../meanings/WordMeaning.svelte'
  import Commentary from './Commentary.svelte'
  import SanskritLine from './SanskritLine.svelte'

  interface Props {
    verse: Verse
    title: string
    onpick: (line: number, words: Word[]) => void
  }
  let { verse, title, onpick }: Props = $props()
  const text = $derived(findVerse(verse.id)?.text.id ?? '')

  const beside = versePanels.filter(({ place }) => place === 'title')
  const below = versePanels.filter(({ place }) => place === 'below')
</script>

<article id={verse.id} style:--lines={verse.lines.length} data-script={settings.script} aria-labelledby="{verse.id}-title">
  <header>
    <h3 id="{verse.id}-title">{title}</h3>
    {#if verse.review.breaks === 'unreviewed'}<a class="unreviewed" href="#/help/unreviewed">Unreviewed</a>{/if}
    {#if beside.length > 0}<span class="beside">{#each beside as { component: Panel }, i (i)}<Panel {verse} />{/each}</span>{/if}
  </header>

  {#if verse.speaker}<p class="sanskrit speaker" lang="sa">{show(settings.view === 'easy' ? verse.speaker.easy : verse.speaker.printed)}</p>{/if}
  {#if settings.view === 'meaning'}
    <ul class="names">
      {#each verse.lines as line, i (i)}
        {#each line.words as word, k (k)}
          <li>
            <button type="button" onclick={() => onpick(i, [word])}>
              <span class="sanskrit" lang="sa">{word.parts.map((part) => show(part)).join(' + ')}</span>
              <span class="meaning"><WordMeaning {word} /></span>
            </button>
          </li>
        {/each}
      {/each}
    </ul>
  {:else}
    {#each verse.lines as line, i (i)}
      <SanskritLine {line} view={settings.view} metre={verse.metre} end={dandaAfter(verse, i)} onpick={(words) => onpick(i, words)} />
    {/each}
  {/if}
  {#if verse.meaning}<p class="meaning"><Meaning source={{ kind: 'verses', text, key: verse.id, field: 'meaning' }} english={verse.meaning} /></p>{/if}
  {#if settings.meanings !== 'en' && (verse.meaning || settings.view === 'meaning')}
    <p class="translation"><a href="#/help/unreviewed">Unreviewed translation</a></p>
  {/if}
  {#if verse.commentary}
    <Commentary title="Translation and commentary" source="R. A. Sastry, 1927, with Śaṅkara’s comments mixed in." text={verse.commentary} />
  {/if}
  {#each below as { component: Panel }, i (i)}<Panel {verse} />{/each}
</article>

<style>
  /* Verses far from the screen are laid out only when they come near it. Without scroll anchoring they would jump. */
  @supports (overflow-anchor: auto) {
    /* A close guess at the height until then: the heading, and its lines, which take two rows each on a phone. */
    /* 2.75rem of this is the closed "Meaning and explanation" row. */
    article { --rows: 1; content-visibility: auto; contain-intrinsic-size: auto calc(4.65rem + var(--lines) * (var(--rows) * 1.75 + 0.35) * 1.45rem * var(--scale)); }
  }
  @media (max-width: 40rem) {
    article { --rows: 2; }
  }
  @media (min-width: 60rem) {
    article { --rows: 1.15; } /* The letters are larger there. */
  }
  article { padding: 1.5rem 0; border-top: 1px solid var(--line); scroll-margin-top: calc(var(--bar, 4rem) + 0.25rem); }
  header { display: flex; align-items: baseline; gap: 0.75rem; margin-bottom: 0.35rem; }
  .beside { display: inline-flex; align-self: center; margin-left: auto; }
  h3 { margin: 0; font: 400 0.9rem var(--ui); color: var(--muted); }
  .sanskrit { font-family: var(--script); }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: left; }
  @media (hover: hover) {
    .names button:hover { background: var(--accent-wash); }
  }
  .speaker { color: var(--muted); }
  .names { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 0 2rem; }
  .names button { display: block; width: 100%; padding: 0.5rem 0; }
  .names .sanskrit { display: block; font-size: calc(1.25rem * var(--scale)); line-height: 1.45; }
  .meaning { display: block; color: var(--muted); }
  .translation { margin: 0.35rem 0 0; font-size: 0.9rem; }
</style>
