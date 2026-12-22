<script lang="ts">
  import { toScript } from '../lib/scripts'

  const rows = [['k', 'kh', 'g', 'gh'], ['c', 'ch', 'j', 'jh'], ['ṭ', 'ṭh', 'ḍ', 'ḍh'], ['t', 'th', 'd', 'dh'], ['p', 'ph', 'b', 'bh']]
  const others = [
    { roman: 'kṛṣṇaḥ', about: 'ருʼ is the vowel ṛ, and ꞉ is ḥ, a light breath.' },
    { roman: 'viśvaṃ', about: 'ம்ʼ is ṃ, the hum at the end. ஶ is ś.' },
  ]
</script>

<p>You can read the verses in Roman letters, Devanagari or seven other Indian scripts. Choose one in <a class="within" href="#/settings">Settings</a>. The text is the same in all of them, with the same hyphens and marks. The app writes each script from the Roman text by rule, and no reader of each script has checked the result yet.</p>
<ul>
  <li><strong>Telugu, Kannada, Malayalam:</strong> a small circle before k, c, t or p and their partners is the matching nasal, as in ordinary print. Malayalam does this only where it has no joined letter. The long e and o are always used, because Sanskrit has no short ones.</li>
  <li><strong>Bengali:</strong> v and b are both ব. Roman shows which one is meant.</li>
  <li><strong>Odia:</strong> v is ବ, the same as b, but ୱ when it is joined below another letter.</li>
  <li><strong>Bengali and Odia:</strong> y is য or ଯ at the start of a word and য় or ୟ after a vowel. Inside a joined word a new part may begin with y, and the app then uses the second letter.</li>
  <li><strong>Gujarati:</strong> nothing special. It has a letter for every sound here.</li>
</ul>

<h3>Tamil</h3>
<p>Tamil has fewer letters than Sanskrit has sounds, so a small raised number shows which sound to say. Many Tamil prayer books do something similar.</p>
<table>
  <tbody>
    {#each rows as row (row[0])}
      <tr>
        {#each row as letter (letter)}
          <td><span class="tamil" lang="sa-Taml">{toScript(`${letter}a`, 'tamil')}</span> <span class="roman" lang="sa-Latn">{letter}a</span></td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
<ul>
  {#each others as { roman, about } (roman)}
    <li><span class="tamil" lang="sa-Taml">{toScript(roman, 'tamil')}</span> <span class="roman" lang="sa-Latn">{roman}</span>: {about}</li>
  {/each}
  <li>ந and ன are the same sound here. ந starts words and stands before t, th, d and dh.</li>
</ul>

<style>
  ul { max-width: 40rem; padding-left: 1.2rem; }
  li { margin: 0.4rem 0; }
  h3 { margin-top: 1.75rem; font-size: 1.15rem; }
  table { width: 100%; max-width: 30rem; border-collapse: collapse; }
  tr { border-top: 1px solid var(--line); }
  td { padding: 0.5rem 0.25rem 0.5rem 0; }
  .tamil { font: 1.25rem/1.6 'Tiro Tamil', var(--verse), var(--deva); }
  .roman { font-family: var(--verse); color: var(--muted); }
</style>
