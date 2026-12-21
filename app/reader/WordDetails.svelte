<script lang="ts">
  import type { Verse, Word } from '../../content/types'
  import { settings, show } from '../lib/settings.svelte'
  import { nameOf, reportLink } from '../lib/text'

  interface Props {
    verse: Verse
    line: number
    words: Word[]
    onclose: () => void
  }
  let { verse, line, words, onclose }: Props = $props()

  const sure = {
    high: 'The sources agree on this split.',
    medium: 'This split is likely, but not certain.',
    low: 'This split is uncertain. The sources give more than one.',
  }

  const open = (dialog: HTMLDialogElement) => dialog.showModal()
</script>

<dialog
  {@attach open}
  {onclose}
  onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
  aria-label="About {words.map((word) => word.form).join(', ')}"
>
  <div class="body">
    {#each words as word (word.name ?? word.form)}
      {@const name = nameOf(word)}
      <section data-script={settings.script}>
        <h2 class="sanskrit">{show(word.form)}</h2>
        {#if name}
          <p class="number">Name {name.n}</p>
          <p class="meaning">{name.meaning}</p>
        {:else}
          <p class="number">A small joining word, not a name</p>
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
        {#if name?.commentary}
          <details>
            <summary>Śaṅkara’s commentary</summary>
            <p>{name.commentary}</p>
            <p class="source">Translated by R. A. Sastry, 1927. The text comes from a scan and has not been proofread, so expect stray marks.</p>
          </details>
        {/if}
      </section>
    {/each}
    <footer>
      <a href={reportLink(verse, line, words)} target="_blank" rel="noreferrer">Report a mistake</a>
      <button type="button" onclick={(event) => event.currentTarget.closest('dialog')?.close()}>Close</button>
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 34rem;
    max-height: 80dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
    overscroll-behavior: contain;
  }
  dialog::backdrop { background: rgb(8 10 30 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  .body { padding: 1.25rem 1.25rem 0; }
  section + section { margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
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
  footer {
    position: sticky;
    bottom: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 1rem -1.25rem 0;
    padding: 0.6rem 1.25rem max(0.6rem, env(safe-area-inset-bottom));
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  footer a { line-height: 2.75rem; }
  button { min-height: 2.75rem; padding: 0 1.25rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--paper); cursor: pointer; }
</style>
