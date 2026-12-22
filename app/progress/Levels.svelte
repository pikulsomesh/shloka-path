<script lang="ts">
  import LanguageTag from '../lib/LanguageTag.svelte'
  import Shelf from '../lib/Shelf.svelte'
  import type { Text } from '../lib/text'
  import { nextLesson, nextStep, versesDone } from './path'
  import { progress } from './progress.svelte'
  import { levelsOf, shortTitleOf } from './verses'

  let { text }: { text: Text } = $props()

  const levels = $derived(levelsOf(text.id))
  const next = $derived(nextLesson(levels, progress.done))
  const started = $derived(levels.some(({ verses }) => verses.some(({ id }) => progress.done.has(id))))
</script>

<p class="back"><a href="#/practise">Practise</a></p>
<h1>{text.title}</h1>
<LanguageTag language={text.language} />
{#if next}
  <p><a class="progress-button main" href="#/practise/{next.verse.id}">{started ? 'Continue' : 'Start learning'}: {shortTitleOf(next.verse)}</a></p>
{/if}
<Shelf fold="All texts" open={text} href={({ id }) => `#/practise/text/${id}`} />

{#key text}
  <section aria-label={text.title}>
    {#each levels as level (level.id)}
      {const count = $derived(versesDone(progress.done, level))}
      <details open={level.id === next?.level.id}>
        <summary>
          <h2>{level.short}</h2>
          <span class="count">{count === level.verses.length ? 'Finished' : `${count} of ${level.verses.length} done`}</span>
        </summary>
        <ul>
          {#each level.verses as verse (verse.id)}
            {const done = $derived(nextStep(progress.done, verse.id) === null)}
            <li>
              <a href="#/practise/{verse.id}" class={{ next: verse.id === next?.verse.id }}>
                <span>{shortTitleOf(verse)}</span>
                <span class="count">{done ? 'Done' : `${progress.done.get(verse.id)?.size ?? 0} of 4 steps`}</span>
              </a>
            </li>
          {/each}
        </ul>
      </details>
    {/each}
  </section>
{/key}

<style>
  .back { margin: 0 0 0.25rem; }
  details { border-top: 1px solid var(--line); max-width: 40rem; }
  details:last-of-type { border-bottom: 1px solid var(--line); }
  summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 3.25rem; cursor: pointer; }
  section { margin-top: 2rem; }
  h2 { margin: 0; font-size: 1.15rem; }
  .count { color: var(--muted); font-size: 0.9rem; white-space: nowrap; }
  ul { list-style: none; margin: 0 0 0.75rem; padding: 0; }
  li a { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 2.75rem; color: var(--ink); text-decoration: none; }
  .next span:first-child { font-weight: 600; color: var(--accent); }
  @media (min-width: 46rem) and (min-height: 30rem) and (pointer: coarse) {
    details { max-width: none; }
    ul { columns: 2; column-gap: 2.5rem; }
    li { break-inside: avoid; }
  }
</style>
