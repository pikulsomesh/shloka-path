<script lang="ts">
  import './buttons.css'
  import { readingLeads } from '../ekadashi/calendar'
  import { welcome } from '../help/welcome.svelte'
  import type { Step } from './format'
  import { nextLesson } from './path'
  import { lastExport, needsBackup, progress } from './progress.svelte'
  import { path, titleOf } from './verses'

  const doing: Record<Step, string> = {
    hear: 'hear it', pieces: 'say it in pieces', line: 'say whole lines', memory: 'recite it from memory',
  }
  const days = (count: number) => (count === 1 ? '1 day' : `${count} days`)

  const next = $derived(nextLesson(path, progress.done))
  const started = $derived(progress.done.size > 0)
  const remind = $derived(progress.state === 'ready' && needsBackup(progress.saved.events, lastExport()))
  const rest = $derived.by(() => {
    const { days: count, restDaysLeft: left, practisedToday } = progress.streak
    if (count === 0) return ''
    if (left === 0) return practisedToday ? 'Practise tomorrow to keep it going.' : 'Practise today to keep it going.'
    return `You can rest for ${days(left)} and keep it.`
  })

  // Someone who has practised, here or on a synced device, needs no welcome.
  $effect(() => {
    if (progress.saved.events.length > 0 && welcome.open) welcome.close()
  })
</script>

<!-- A first-time visitor sees only the welcome card, which has its own button, unless nothing can be saved here. -->
{#if progress.state !== 'loading' && !(progress.state === 'ready' && welcome.open && progress.saved.events.length === 0)}
  <section aria-label="Practice">
    {#if next}
      <p><a class={['progress-button', !readingLeads() && 'main']} href="#/practise/{next.verse.id}">{started ? 'Continue' : 'Start learning'}: {titleOf(next.verse)}</a></p>
      <p class="muted">Next step: {doing[next.step]}.</p>
    {:else}
      <p>You have finished every lesson. <a href="#/practise">Practise any verse again</a>.</p>
    {/if}

    {#if progress.due.length > 0}
      <p><a class="progress-button" href="#/practise/review">Review {progress.due.length} {progress.due.length === 1 ? 'word' : 'words'}</a></p>
    {/if}

    {#if progress.streak.days > 0}
      <p data-testid="streak"><strong>{days(progress.streak.days)} of practice</strong> in this streak. {rest}</p>
    {/if}
    {#if progress.readings > 0}
      <p>Full readings: {progress.readings}</p>
    {/if}
    {#if progress.state === 'unsaved'}
      <p role="alert">This browser is not letting the app save, so your progress will be lost when you close it. A private window can cause this.</p>
    {:else if remind}
      <p>Browsers can clear saved progress. <a href="#/settings">Export a copy to keep it safe</a>.</p>
    {/if}
  </section>
{/if}

<style>
  section { margin: 1.25rem 0; }
  .muted { color: var(--muted); }
</style>
