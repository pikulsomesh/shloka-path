<script lang="ts">
  import MoreLinks from '../lib/MoreLinks.svelte'
  import { nextLesson, nextStep, versesDone } from './path'
  import { progress } from './progress.svelte'
  import { path, titleOf } from './verses'

  const started = $derived(progress.done.size > 0)
  const next = $derived(nextLesson(path, progress.done))
</script>

<h1>Practise</h1>
{#if next}
  <p><a class="progress-button main" href="#/practise/{next.verse.id}">{started ? 'Continue' : 'Start learning'}: {titleOf(next.verse)}</a></p>
{/if}
{#if progress.due.length > 0}
  <p><a class="progress-button" href="#/practise/review">Review {progress.due.length} {progress.due.length === 1 ? 'word' : 'words'}</a></p>
{/if}
{#if !started}
  <p>Each verse has four steps: hear it, say it in pieces, say whole lines, then recite from memory. You rate each try yourself.</p>
{/if}

<MoreLinks on="practise" title="More to practise" brief />

{#each new Set(path.map(({ text }) => text)) as text (text)}
  <section aria-label={text}>
    <h2>{text}</h2>
    {#each path.filter((level) => level.text === text) as level (level.id)}
      {const count = $derived(versesDone(progress.done, level))}
      <details open={level.id === next?.level.id}>
        <summary>
          <h3>{level.short}</h3>
          <span class="count">{count === level.verses.length ? 'Finished' : `${count} of ${level.verses.length} done`}</span>
        </summary>
        <ul>
          {#each level.verses as verse (verse.id)}
            {const done = $derived(nextStep(progress.done, verse.id) === null)}
            <li>
              <a href="#/practise/{verse.id}" class={{ next: verse.id === next?.verse.id }}>
                <span>{titleOf(verse)}</span>
                <span class="count">{done ? 'Done' : `${progress.done.get(verse.id)?.size ?? 0} of 4 steps`}</span>
              </a>
            </li>
          {/each}
        </ul>
      </details>
    {/each}
  </section>
{/each}

<style>
  details { border-top: 1px solid var(--line); max-width: 40rem; }
  details:last-of-type { border-bottom: 1px solid var(--line); }
  summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 3.25rem; cursor: pointer; }
  section { margin-top: 2rem; }
  h2 { margin: 0 0 0.5rem; }
  h3 { margin: 0; font-size: 1.15rem; }
  .count { color: var(--muted); font-size: 0.9rem; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
  a:not(p a) { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 2.75rem; color: var(--ink); text-decoration: none; }
  .next span:first-child { font-weight: 600; color: var(--accent); }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    details { max-width: none; }
    ul { columns: 2; column-gap: 2.5rem; }
    li { break-inside: avoid; }
  }
</style>
