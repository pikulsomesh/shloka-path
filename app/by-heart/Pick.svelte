<script lang="ts">
  import { progress } from '../progress/progress.svelte'
  import { path, titleOf } from '../progress/verses'
  import { isKnown, nextToLearn, toSayAgain } from './next'

  const again = $derived(toSayAgain(progress.dueVerses))
  const next = $derived(again[0] ?? nextToLearn(progress.done))
  const known = $derived(path.flatMap((level) => level.verses).filter((verse) => isKnown(progress.done, verse)).length)
  const open = $derived(path.find((level) => next && level.verses.includes(next))?.id)
</script>

<p class="back"><a href="#/practise">Practise</a></p>
<h1>Learn by heart</h1>
<p>Words disappear a few at a time, until you can say the whole verse. You judge how it went, and your voice is not recorded.</p>
{#if next}
  <p><a class="progress-button main" href="#/by-heart/{next.id}">{again.length > 0 ? 'Say again' : known > 0 ? 'Continue' : 'Start'}: {titleOf(next)}</a></p>
{/if}
{#if again.length > 1}
  <h2>Say again today</h2>
  <ul>
    {#each again as verse (verse.id)}<li><a class="row" href="#/by-heart/{verse.id}">{titleOf(verse)}</a></li>{/each}
  </ul>
{/if}

<h2>Choose a verse</h2>
{#each path as level (level.id)}
  {const count = $derived(level.verses.filter((verse) => isKnown(progress.done, verse)).length)}
  <details open={level.id === open}>
    <summary>
      <h3>{level.title}</h3>
      <span class="count">{count} of {level.verses.length} by heart</span>
    </summary>
    <ul>
      {#each level.verses as verse (verse.id)}
        <li>
          <a class="row" href="#/by-heart/{verse.id}">
            <span>{titleOf(verse)}</span>
            {#if isKnown(progress.done, verse)}<span class="count">By heart</span>{/if}
          </a>
        </li>
      {/each}
    </ul>
  </details>
{/each}

<style>
  .back { margin: 0 0 0.25rem; }
  details { border-top: 1px solid var(--line); max-width: 40rem; }
  details:last-of-type { border-bottom: 1px solid var(--line); }
  h2 { margin-bottom: 0.75rem; }
  summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 3.25rem; cursor: pointer; }
  h3 { margin: 0; font-size: 1.15rem; }
  .count { color: var(--muted); font-size: 0.9rem; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; max-width: 40rem; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 2.75rem; color: var(--ink); text-decoration: none; }
</style>
