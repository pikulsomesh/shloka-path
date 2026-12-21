<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'

  // From verse 1. A test compares these with the text.
  const views = [
    { name: 'As printed', text: 'viṣṇurvaṣaṭkāro', about: 'The words run together, as in a book.' },
    { name: 'Easy to say', text: 'viṣṇur-vaṣaṭ-kāro', about: 'The same sounds in short pieces. Say them slowly, then run them together without stopping at the hyphens.' },
    { name: 'By meaning', text: 'viṣṇuḥ, vaṣaṭ + kāraḥ', about: 'The real words. A plus sign joins the parts of one word.' },
  ]
</script>

<div data-script={settings.script}>
  <p>Every verse can be shown in three ways. Choose one at the top of the Read page.</p>
  <dl class="views">
    {#each views as { name, text, about } (name)}
      <div>
        <dt>{name}</dt>
        <dd><span class="sanskrit" lang="sa">{show(text)}</span>{about}</dd>
      </div>
    {/each}
  </dl>
  <p>Sounds change where Sanskrit words meet. Here the end of <span class="inline" lang="sa">{show('viṣṇuḥ')}</span> becomes r before the next word. Chant what the first two views show. Tap a word to see which sounds changed.</p>

  <dl class="marks">
    <div>
      <dt class="sanskrit">-</dt>
      <dd>A place to split a long word while you learn it. It is not a pause.</dd>
    </div>
    <div>
      <dt class="sanskrit">ā ī ū</dt>
      <dd>A line on top means a long vowel. Hold it for two beats.</dd>
    </div>
    <div>
      <dt class="sanskrit">’</dt>
      <dd>An “a” has dropped out here. The mark itself is silent.</dd>
    </div>
    <div>
      <dt class="danda">। ॥</dt>
      <dd>The end of a line, and the end of a verse. Breathe here.</dd>
    </div>
  </dl>
</div>

<style>
  dl { margin: 1rem 0; }
  dl > div { padding: 0.7rem 0; border-top: 1px solid var(--line); }
  dd { margin: 0; max-width: 40rem; }
  .views dt { color: var(--muted); font-size: 0.9rem; }
  .views .sanskrit { display: block; font-size: 1.45rem; line-height: 1.5; }
  .sanskrit, .inline { font-family: var(--verse); }
  [data-script='devanagari'] :is(.views .sanskrit, .inline), .danda { font-family: var(--deva); }
  .marks > div { display: grid; grid-template-columns: 5rem 1fr; align-items: baseline; }
  .marks dt { font-size: 1.3rem; color: var(--mark); }
</style>
