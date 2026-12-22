<script lang="ts">
  import { t } from '../lib/labels'
  import { untrack } from 'svelte'
  import { scripts } from '../lib/scripts'
  import { progress } from '../progress/progress.svelte'
  import { dueLetters } from './progress'
  import { reviewRound } from './questions'
  import Round from './Round.svelte'
  import type { Course } from './scripts'

  let { course }: { course: Course } = $props()

  const due = $derived(dueLetters(progress.saved.events, course, progress.today))
  // The answers change what is due, and must not take the round away.
  const some = untrack(() => due.length > 0)
</script>

<p class="back"><a href="#/learn-script/{course}">All lessons</a></p>
<h1>Letters to look at again</h1>
<p class="quiet">{t(scripts[course].name)}</p>

{#if some}
  <Round {course} make={() => reviewRound(due, course)} save={(right, missed) => progress.record({ kind: 'letters', script: course, right, missed })}>
    <a class="filled" href="#/learn-script/{course}">Done</a>
  </Round>
{:else}
  <p>No letters are due today. They come back after 1, 3, 7, 14 and 30 days.</p>
{/if}

<style>
  .back { margin: 0 0 0.25rem; }
  .quiet { margin-top: 0.25rem; color: var(--muted); }
</style>
