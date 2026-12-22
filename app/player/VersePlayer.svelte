<script lang="ts">
  import Choice from '../lib/Choice.svelte'
  import Controls from './Controls.svelte'
  import { repeatCounts, speeds } from './preferences'
  import { playerSession } from './session.svelte'
  import { recordedVerse } from './source'

  /** Plays one verse by id, for lessons and other pages. It never uses test tones. */
  let { verse }: { verse: string } = $props()

  const session = playerSession()
  const { player } = session
  const item = $derived(recordedVerse(verse))
  const mine = $derived(player.items.length === 1 && player.item?.verse.id === verse)

  function start() {
    if (item) player.start([item])
  }
</script>

{#if !item}
  <p>There is no recording of this verse yet.</p>
{:else}
  <div class="one">
    {#if mine || !player.active}
      <Controls {player} onstart={start} />
    {:else}
      <button onclick={start}>Play this verse</button>
    {/if}
    {#if mine && player.state === 'failed'}<p role="status">The sound could not be loaded. Check your connection.</p>{/if}
    <Choice
      label="Speed"
      options={speeds.map((value) => ({ value: String(value), label: `${value}×` }))}
      bind:value={() => String(session.preferences.speed), (value) => session.adjust({ speed: Number(value) })}
    />
    <Choice
      label="Times to hear it"
      options={repeatCounts.map((value) => ({ value: String(value), label: String(value) }))}
      bind:value={() => String(session.preferences.repeats), (value) => session.adjust({ repeats: Number(value) })}
    />
    {#if item.verse.audioReview !== 'approved'}
      <p>Unreviewed. A computer voice made this chanting, and no person has checked it yet.</p>
    {/if}
  </div>
{/if}

<style>
  .one { display: grid; gap: 1rem; justify-items: start; }
  p { margin: 0; color: var(--muted); }
  button { min-height: 3.25rem; padding: 0 1.25rem; border: 1px solid var(--accent); border-radius: 1.65rem; background: none; cursor: pointer; }
</style>
