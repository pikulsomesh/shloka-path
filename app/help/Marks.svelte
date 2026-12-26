<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'

  // From verse 1. A test compares these with the text.
  const views = [
    { title: 'As printed', text: 'viṣṇurvaṣaṭkāro', about: 'The words run together, as in a book.' },
    { title: 'Easy to say', text: 'viṣṇur-vaṣaṭ-kāro', about: 'The same sounds in short pieces. Say them slowly, then run them together without stopping at the hyphens.' },
    { title: 'By meaning', text: 'viṣṇuḥ, vaṣaṭ + kāraḥ', about: 'The real words. A plus sign joins the parts of one word.' },
  ]
</script>

<div data-script={settings.script}>
  <p>Every verse can be shown in three ways. Above the verse you choose between the first two, or “Both” to have one below the other. “Word by word” below the verse is the third.</p>
  <dl class="views">
    {#each views as { title, text, about } (title)}
      <div>
        <dt>{title}</dt>
        <dd><span class="sanskrit" lang="sa">{show(text)}</span>{about}</dd>
      </div>
    {/each}
  </dl>
  <p>Sounds change where Sanskrit words meet. Here the end of <span class="inline" lang="sa">{show('viṣṇuḥ')}</span> becomes r before the next word. Chant what the first two views show. Tap a word to see which sounds changed.</p>

  <dl class="marks">
    <div>
      <dt class="sanskrit">-</dt>
      <dd>A place to split a long word. Say the pieces one after another, without a pause.</dd>
    </div>
    <div>
      <dt class="sanskrit"><span class="long" lang="sa">{show('e')}</span></dt>
      <dd>A line under a letter means its vowel is long. Hold it for two beats.</dd>
    </div>
    <div>
      <dt class="sanskrit"><span class="changed" lang="sa">{show('ro')}</span></dt>
      <dd>A shaded letter is a sound that changed because two words meet. Say it as written. A final m often becomes ṃ. That is too common to shade.</dd>
    </div>
    <div>
      <dt class="sanskrit">ā ī ū</dt>
      <dd>In Roman letters, a line on top also means a long vowel.</dd>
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
  <p><a class="go" href="#/settings/marks">Turn the underlines and shading on or off</a></p>
</div>

<style>
  dl { margin: 1rem 0; }
  dl > div { padding: 0.7rem 0; border-top: 1px solid var(--line); }
  dd { margin: 0; max-width: 40rem; }
  .views dt { color: var(--muted); font-size: 0.9rem; }
  .views .sanskrit { display: block; font-size: 1.45rem; line-height: 1.5; }
  .sanskrit, .inline { font-family: var(--verse); }
  :is(.views .sanskrit, .inline, .long, .changed) { font-family: var(--script); }
  .danda { font-family: var(--deva); }
  .marks > div { display: grid; grid-template-columns: 5rem 1fr; align-items: baseline; }
  .marks dt { font-size: 1.3rem; color: var(--mark); }
  .marks .long { color: var(--ink); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-underline-offset: 0.22em; }
  .marks .changed { background: var(--mark-wash); border-radius: 0.2em; }
</style>
