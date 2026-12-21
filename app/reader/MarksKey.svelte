<script lang="ts">
  import { settings, show } from '../lib/settings.svelte'

  const roman = $derived(settings.script === 'roman')
  // How the marked Roman letters are said, for a reader who knows English.
  const sounds: [letters: string, how: string][] = [
    ['ā ī ū', 'a, i and u held for two beats'],
    ['ṭ ḍ ṇ', 't, d and n with the tongue curled back'],
    ['ś ṣ', 'both close to “sh”. For ṣ the tongue curls back'],
    ['c', '“ch” as in “church”'],
    ['th dh ph bh', 't, d, p and b with a puff of breath'],
    ['ṛ', 'an r that works as a vowel, close to “ri”'],
    ['ṃ', 'a hum that follows the vowel. At the end of a word it is an m that meets a consonant, which is so common that it is not shaded'],
    ['ḥ', 'a short breath after the vowel'],
    ['’', 'an a that has fallen silent'],
  ]
</script>

<details lang="en">
  <summary>How to read the marks</summary>
  <ul>
    <li><b class="break">-</b> A place to split a long word. Say the pieces one after another, without a pause.</li>
    {#if settings.marks === 'on'}
      <li><span class="sample long" lang="sa">{show('e')}</span> A line under a letter: its vowel is long, so hold it for two beats.</li>
      <li>
        <span class="sample changed" lang="sa">{show('ro')}</span> A shaded letter: the sound changed because two words meet. Say it as
        written. Tap the word in Read to see the word on its own.
      </li>
    {/if}
    <li>Each row that starts at the edge is a quarter verse, and its end is a good place to breathe. An indented row carries on the one above. On a wide screen two quarters sit side by side.</li>
  </ul>
  {#if roman}
    <dl>
      {#each sounds as [letters, how] (letters)}<div><dt class="sample" lang="sa-Latn">{letters}</dt><dd>{how}</dd></div>{/each}
    </dl>
  {/if}
  <p class="quiet">The hyphens and shading come from word splits that are still unreviewed.</p>
  <p class="quiet"><a href="#/settings">Turn the underlines and shading on or off</a></p>
</details>

<style>
  details { margin: 0.75rem 0; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { margin: 0.5rem 0; max-width: 40rem; }
  .sample { font-family: var(--verse); font-size: 1.2rem; }
  .break { color: var(--mark); }
  .long { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--muted) 70%, transparent); text-underline-offset: 0.22em; }
  .changed { background: var(--mark-wash); color: var(--mark); border-radius: 0.2em; }
  dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); gap: 0.4rem 2rem; margin: 1rem 0; }
  dl div { display: grid; grid-template-columns: 6.5rem 1fr; align-items: baseline; }
  dd { margin: 0; }
  .quiet { color: var(--muted); }
</style>
