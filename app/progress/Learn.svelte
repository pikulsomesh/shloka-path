<script lang="ts">
  import './buttons.css'
  import { welcome } from '../help/welcome.svelte'
  import { isKnown } from './format'
  import { lastExport, needsBackup, progress } from './progress.svelte'
  import { t } from '../lib/labels'

  const days = (count: number) => (count === 1 ? t('1 day') : t`${count} days`)

  const remind = $derived(progress.state === 'ready' && needsBackup(progress.saved.events, lastExport()))
  const rest = $derived.by(() => {
    const { days: count, restDaysLeft: left, practisedToday } = progress.streak
    if (count === 0) return ''
    if (left === 0) return practisedToday ? t('Practise tomorrow to keep it going.') : t('Practise today to keep it going.')
    return t`You can rest for ${days(left)} and keep it.`
  })

  // Someone who has practised, here or on a synced device, needs no welcome.
  $effect(() => {
    if (progress.saved.events.some(isKnown) && welcome.open) welcome.close()
  })
</script>

{#if progress.state === 'unsaved' || progress.due.length > 0 || progress.streak.days > 0 || progress.readings > 0 || remind}
  <section class="card" aria-label="Practice">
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
      <p>Browsers can clear saved progress. <a class="go" href="#/settings/data">Export a copy to keep it safe</a></p>
    {/if}
  </section>
{/if}
