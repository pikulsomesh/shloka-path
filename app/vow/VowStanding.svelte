<script lang="ts">
  import { writeDate } from '../ekadashi/calendar'
  import { progress } from '../progress/progress.svelte'
  import { keeping, step } from './keeping.svelte'
  import MakeVow from './MakeVow.svelte'

  const vow = $derived(keeping.vow!)
  const now = $derived(keeping.standing)

  let asking = $state(false)
  let again = $state(false)
  let failed = $state(false)

  async function stop() {
    failed = false
    try {
      await progress.record({ kind: 'vow-end', vow: vow.id })
    } catch {
      failed = true
    }
  }
</script>

{#if again && !now?.next}
  <MakeVow />
{:else}
  <p class="back"><a href="#/ekadashi">Ekadashi</a></p>
  <h1>Your reading vow</h1>
  {#if keeping.text}<h2>{keeping.text.title}</h2>{/if}
  {#if vow.intention}<blockquote>{vow.intention}</blockquote>{/if}

  {#if !now}
    <p>This version of the app does not have the text of your vow. Reload the app to update it.</p>
  {:else if now.next}
    <progress max={now.total} value={now.done} aria-label="Progress of your vow"></progress>
    <p role="status">
      {now.done} of {now.total} {vow.way === 'parts' ? 'parts' : 'readings'} done.
      {#if now.doneToday}Today’s reading is done.{/if}
    </p>
    <p>{now.doneToday ? 'Next' : 'Today'}: {step(vow.way, now.done + 1, now.total)}{keeping.part ? `, ${keeping.part}` : ''}.</p>
    <p><a class={['progress-button', !now.doneToday && 'main']} href={keeping.href}>{now.doneToday ? 'Read the next one now' : 'Read it now'}</a></p>
    <p class="quiet">If you read every day, the last day is {writeDate(now.lastDay, 'short')}.</p>

    {#if asking}
      <div role="group" aria-label="Stop this vow">
        <p>Stop this vow? What you have read stays in your history. You can begin another at any time.</p>
        <div class="row">
          <button type="button" class="progress-button" onclick={() => (asking = false)}>Keep going</button>
          <button type="button" class="progress-button" onclick={stop}>Stop the vow</button>
        </div>
      </div>
    {:else}
      <button type="button" class="link" onclick={() => (asking = true)}>Stop this vow</button>
    {/if}
    {#if failed}<p role="alert">That could not be saved. Try again.</p>{/if}
  {:else}
    <p role="status"><strong>Your vow is complete.</strong> {now.total} of {now.total} {vow.way === 'parts' ? 'parts' : 'readings'}, finished on {writeDate(now.lastDay, 'short')}.</p>
    <p><button type="button" class="progress-button main" onclick={() => (again = true)}>Make another vow</button></p>
  {/if}
  <p><a class="family" href="#/vow/family">Share out a reading in your family</a></p>
{/if}

<style>
  .family { line-height: 2.75rem; }
  .back { margin: 0 0 0.25rem; }
  h2 { margin: 0.75rem 0; }
  blockquote { max-width: 40rem; margin: 1rem 0; padding: 0 0 0 1rem; border-left: 3px solid var(--accent); white-space: pre-line; overflow-wrap: anywhere; }
  progress { width: 100%; max-width: 30rem; height: 0.6rem; accent-color: var(--action); }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .quiet { color: var(--muted); }
  .link { min-height: 2.75rem; padding: 0; border: 0; background: none; color: var(--muted); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
</style>
