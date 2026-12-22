<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'
</script>

<details>
  <summary>How to read the marks</summary>
  <ul>
    <li><b class="break">-</b> A place to split a long word. Say the pieces one after another, without a pause.</li>
    {#if settings.marks === 'on'}
      <li><span class="sample long" lang="sa">{show('e')}</span> A line under a letter: its vowel is long, so hold it for two beats.</li>
      <li>
        <span class="sample changed" lang="sa">{show('ro')}</span> A shaded letter: the sound changed because two words meet. Say it as
        written. Tap the word in Read to see the word on its own.
        A final m often becomes ṃ. That is too common to shade.
      </li>
    {/if}
    <li>Each row that starts at the edge is a quarter verse, and its end is a good place to breathe. An indented row carries on the one above. On a wide screen two quarters sit side by side.</li>
  </ul>
  <p><a class="go" href="#/help/letters">How to say the letters</a></p>
  <p class="quiet">The hyphens and shading come from word splits that are still unreviewed.</p>
  <p class="quiet"><a class="go" href="#/settings/marks">Turn the underlines and shading on or off</a></p>
</details>

<style>
  details { margin: 0.75rem 0; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { margin: 0.5rem 0; max-width: 40rem; }
  .sample { font-family: var(--script); font-size: 1.2rem; }
  .break { color: var(--mark); }
  .long { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-underline-offset: 0.22em; }
  .changed { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  .quiet { color: var(--muted); }
</style>
