<script lang="ts">
  import { isVowel, toDevanagari, withLongMarks } from '../lib/sanskrit'
  import { settings, show } from '../lib/settings.svelte'
  import { letterGroups, plainLetters } from './letters'
  import { t } from '../lib/labels'

  const roman = (text: string) => (settings.longMarks === 'marked' ? withLongMarks(text) : text)
  /** A letter alone in Devanagari. A consonant needs an a after it, and ṃ and ḥ need one before. */
  const alone = (letter: string) =>
    toDevanagari(/[ṃḥ]/.test(letter) ? `a${letter}` : isVowel(letter) ? letter : `${letter}a`)
</script>

<div data-script={settings.script}>
  <p>Four habits make the most difference:</p>
  <ul>
    <li>Hold long vowels for twice as long as short ones.</li>
    <li>Say an h after a consonant as a puff of breath.</li>
    <li>Curl the tongue back for letters with a dot below: ṭ ḍ ṇ ṣ.</li>
    <li>Say ḥ at the end of a word as a light breath, not a strong h.</li>
  </ul>
  <p>The English words are only near matches, and customs differ between regions. Follow your teacher or family where they differ from this page.</p>
  <p>To learn the sounds step by step, take the short course on <a class="within" href="#/sounds">sounds and rhythm</a>.</p>

  {#each letterGroups as { title, about, letters } (title)}
    <h3>{title}</h3>
    {#if about}<p>{about}</p>{/if}
    <table>
      <thead class="hidden">
        <tr><th scope="col">Letter</th><th scope="col">How to say it</th></tr>
      </thead>
      <tbody>
        {#each letters as { letter, say, example } (letter)}
          <tr>
            <th scope="row"><span class="roman" lang="sa-Latn">{roman(letter)}</span> <span class="deva" lang="sa">{alone(letter)}</span></th>
            <td>{t(say)}{#if example}<span class="example" lang="sa">{show(example)}</span>{/if}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/each}
  <p>The rest are close to English: {plainLetters.join(', ')}. Say k and p without a puff of breath.</p>
</div>

<style>
  h3 { margin-top: 1.75rem; font-size: 1.15rem; }
  ul { max-width: 40rem; padding-left: 1.2rem; }
  table { width: 100%; max-width: 40rem; margin-top: 0.5rem; border-collapse: collapse; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  tr { border-top: 1px solid var(--line); }
  th, td { padding: 0.55rem 0; text-align: left; vertical-align: baseline; }
  tbody th { width: 6rem; font-weight: 400; white-space: nowrap; }
  .roman { display: inline-block; min-width: 2.2rem; font: 700 1.35rem var(--verse); color: var(--accent); }
  .deva { font: 1.2rem var(--deva); color: var(--muted); }
  .example { display: block; font: 1.15rem var(--script); }
</style>
